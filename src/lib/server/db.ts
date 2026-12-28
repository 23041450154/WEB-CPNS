import { AsyncLocalStorage } from "node:async_hooks";
import path from "node:path";
import pg from "pg";
import type { ExamSettings } from "../types.ts";
import { hashPassword } from "./password.ts";

// BIGINT dan COUNT dibaca sebagai number (nilainya jauh di bawah batas aman), DATE sebagai "YYYY-MM-DD".
pg.types.setTypeParser(pg.types.builtins.INT8, Number);
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

export const DEFAULT_SETTINGS: ExamSettings = {
  skd: {
    durationMinutes: 100,
    twk: { count: 30, passing: 65, correct: 5, wrong: 0 },
    tiu: { count: 35, passing: 80, correct: 5, wrong: 0 },
    tkp: { count: 45, passing: 166 },
  },
  skb: { durationMinutes: 80, minCount: 80, maxCount: 100, passing: null, correct: 5, wrong: 0 },
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value JSONB NOT NULL);

CREATE TABLE IF NOT EXISTS tiers (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  features JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'user')),
  tier_id INTEGER NOT NULL REFERENCES tiers(id),
  expires_on DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  features JSONB,
  skb_access JSONB,
  created_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS banks (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('TWK', 'TIU', 'TKP', 'SKB')),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  deleted_at BIGINT
);
CREATE UNIQUE INDEX IF NOT EXISTS banks_skd_once ON banks(kind) WHERE kind <> 'SKB';
CREATE UNIQUE INDEX IF NOT EXISTS banks_skb_name
  ON banks(lower(name)) WHERE kind = 'SKB' AND deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS questions (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  bank_id INTEGER NOT NULL REFERENCES banks(id),
  topic TEXT NOT NULL DEFAULT '',
  text TEXT NOT NULL,
  image TEXT,
  options JSONB NOT NULL,
  answer INTEGER,
  explanation TEXT NOT NULL DEFAULT '',
  created_at BIGINT NOT NULL,
  deleted_at BIGINT
);
CREATE INDEX IF NOT EXISTS questions_bank ON questions(bank_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS seen (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_id INTEGER NOT NULL REFERENCES questions(id),
  bank_id INTEGER NOT NULL REFERENCES banks(id),
  PRIMARY KEY (user_id, question_id)
);
CREATE INDEX IF NOT EXISTS seen_bank ON seen(user_id, bank_id);

CREATE TABLE IF NOT EXISTS attempts (
  id UUID PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('tryout', 'drill')),
  kind TEXT NOT NULL CHECK (kind IN ('SKD', 'SKB')),
  bank_id INTEGER REFERENCES banks(id),
  title TEXT NOT NULL,
  sections JSONB NOT NULL,
  started_at BIGINT NOT NULL,
  deadline_at BIGINT,
  finished_at BIGINT,
  result JSONB
);
CREATE INDEX IF NOT EXISTS attempts_user ON attempts(user_id, started_at);
CREATE UNIQUE INDEX IF NOT EXISTS attempts_one_running_tryout
  ON attempts(user_id) WHERE mode = 'tryout' AND finished_at IS NULL;

CREATE TABLE IF NOT EXISTS attempt_items (
  attempt_id UUID NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  no INTEGER NOT NULL,
  section TEXT NOT NULL,
  question_id INTEGER NOT NULL REFERENCES questions(id),
  choice INTEGER,
  doubt BOOLEAN NOT NULL DEFAULT FALSE,
  points INTEGER NOT NULL DEFAULT 0,
  best BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (attempt_id, no)
);
`;

const SETUP_LOCK = 7_205_001;

async function setup(client: pg.PoolClient) {
  await client.query("BEGIN");
  try {
    await client.query("SELECT pg_advisory_xact_lock($1)", [SETUP_LOCK]);
    await client.query(SCHEMA);
    await client.query(
      "INSERT INTO settings (key, value) VALUES ('exam', $1) ON CONFLICT DO NOTHING",
      [JSON.stringify(DEFAULT_SETTINGS)],
    );
    await client.query(
      `INSERT INTO tiers (id, name, features) VALUES
       (1, 'Dasar', '["skd_tryout"]'),
       (2, 'Menengah', '["skd_tryout", "skd_drill", "pembahasan"]'),
       (3, 'Lengkap', '["skd_tryout", "skb_tryout", "skd_drill", "skb_drill", "pembahasan"]')
       ON CONFLICT DO NOTHING`,
    );
    await client.query(
      `INSERT INTO banks (kind, name)
       SELECT v.kind, v.name FROM (VALUES
         (1, 'TWK', 'Tes Wawasan Kebangsaan'),
         (2, 'TIU', 'Tes Intelegensia Umum'),
         (3, 'TKP', 'Tes Karakteristik Pribadi')) AS v(position, kind, name)
       WHERE NOT EXISTS (SELECT 1 FROM banks b WHERE b.kind = v.kind)
       ORDER BY v.position`,
    );

    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    const { rowCount } = await client.query("SELECT 1 FROM users WHERE role = 'admin' LIMIT 1");
    if (!rowCount && ADMIN_EMAIL && ADMIN_PASSWORD) {
      await client.query(
        `INSERT INTO users (name, email, password_hash, role, tier_id, created_at)
         VALUES ('Admin', $1, $2, 'admin', 3, $3)`,
        [ADMIN_EMAIL.trim().toLowerCase(), hashPassword(ADMIN_PASSWORD), Date.now()],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

async function connect(): Promise<pg.Pool> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL belum diisi. Lihat .env.example.");
  const pool = new pg.Pool({ connectionString, max: 10, connectionTimeoutMillis: 10_000 });
  pool.on("error", (error) => console.error("Koneksi PostgreSQL terputus:", error.message));
  try {
    const client = await pool.connect();
    try {
      await setup(client);
    } finally {
      client.release();
    }
    return pool;
  } catch (error) {
    await pool.end();
    throw error;
  }
}

// Disimpan di globalThis supaya hot reload saat dev tidak membuka pool baru terus-menerus.
const holder = globalThis as unknown as { __cpnsPool?: Promise<pg.Pool> };

function getPool(): Promise<pg.Pool> {
  holder.__cpnsPool ??= connect().catch((error) => {
    holder.__cpnsPool = undefined;
    throw error;
  });
  return holder.__cpnsPool;
}

export async function closePool() {
  await (await holder.__cpnsPool)?.end();
  holder.__cpnsPool = undefined;
}

const transaction = new AsyncLocalStorage<pg.PoolClient>();

async function query(sql: string, params: unknown[]) {
  return (transaction.getStore() ?? (await getPool())).query(sql, params);
}

export const all = async <T>(sql: string, ...params: unknown[]): Promise<T[]> =>
  (await query(sql, params)).rows;

export const one = async <T>(sql: string, ...params: unknown[]): Promise<T | undefined> =>
  (await query(sql, params)).rows[0];

/** Mengembalikan jumlah baris yang berubah. */
export const run = async (sql: string, ...params: unknown[]): Promise<number> =>
  (await query(sql, params)).rowCount ?? 0;

/** Semua query di dalam `work` memakai transaksi yang sama. Panggilan bersarang ikut transaksi luar. */
export async function tx<T>(work: () => Promise<T>): Promise<T> {
  if (transaction.getStore()) return work();
  const client = await (await getPool()).connect();
  let broken: Error | undefined;
  try {
    await client.query("BEGIN");
    const result = await transaction.run(client, work);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch((e: Error) => (broken = e));
    throw error;
  } finally {
    client.release(broken);
  }
}

export const isDuplicate = (error: unknown) =>
  error instanceof pg.DatabaseError && error.code === "23505";

/** Folder gambar soal. */
export function dataDir(): string {
  return path.resolve(/* turbopackIgnore: true */ process.env.DATA_DIR || "data");
}
