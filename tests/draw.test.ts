import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import EmbeddedPostgres from "embedded-postgres";
import { closePool, one, run, tx } from "../src/lib/server/db.ts";
import { BankTooSmallError, drawQuestions } from "../src/lib/server/draw.ts";

const freePort = () =>
  new Promise<number>((resolve) => {
    const server = createServer().listen(0, "127.0.0.1", () => {
      const { port } = server.address() as { port: number };
      server.close(() => resolve(port));
    });
  });

let postgres: EmbeddedPostgres;

before(async () => {
  const port = await freePort();
  postgres = new EmbeddedPostgres({
    databaseDir: mkdtempSync(path.join(tmpdir(), "cpns-test-")),
    port,
    user: "test",
    password: "test",
    persistent: false,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    onLog: () => {},
  });
  await postgres.initialise();
  await postgres.start();
  process.env.DATABASE_URL = `postgresql://test:test@localhost:${port}/postgres`;
});

after(async () => {
  await closePool();
  await postgres.stop();
});

let counter = 0;

async function newUser() {
  const user = await one<{ id: number }>(
    `INSERT INTO users (name, email, password_hash, role, tier_id, created_at)
     VALUES ('x', $1, 'x', 'user', 1, 0) RETURNING id`,
    `${++counter}@test`,
  );
  return user!.id;
}

async function newBank(size: number) {
  const bank = await one<{ id: number }>(
    "INSERT INTO banks (kind, name) VALUES ('SKB', $1) RETURNING id",
    `bank ${++counter}`,
  );
  await run(
    `INSERT INTO questions (bank_id, text, options, answer, created_at)
     SELECT $1, 'soal ' || n, '[]', 0, 0 FROM generate_series(1, $2::int) AS n`,
    bank!.id,
    size,
  );
  return bank!.id;
}

const draw = (user: number, bank: number, count: number) => tx(() => drawQuestions(user, bank, count));
const overlap = (a: number[], b: number[]) => a.filter((id) => b.includes(id));

test("soal tidak berulang sampai seluruh bank pernah muncul", async () => {
  const [user, bank] = [await newUser(), await newBank(90)];
  const rounds = [await draw(user, bank, 30), await draw(user, bank, 30), await draw(user, bank, 30)];
  assert.equal(new Set(rounds.flatMap((r) => r.ids)).size, 90);
  assert.ok(rounds.every((r) => !r.restarted));

  const next = await draw(user, bank, 30);
  assert.equal(next.restarted, true);
  assert.equal(new Set(next.ids).size, 30);
});

test("sisa bank yang kurang dipakai semua, lalu dilengkapi dari putaran baru tanpa duplikat", async () => {
  const [user, bank] = [await newUser(), await newBank(50)];
  const first = (await draw(user, bank, 30)).ids;
  const second = await draw(user, bank, 30);
  assert.equal(second.restarted, true);
  assert.equal(new Set(second.ids).size, 30);
  assert.equal(overlap(second.ids, first).length, 10);

  const third = await draw(user, bank, 30);
  assert.equal(third.restarted, false);
  assert.equal(overlap(third.ids, overlap(second.ids, first)).length, 0);
});

test("putaran tiap peserta terpisah", async () => {
  const bank = await newBank(30);
  await draw(await newUser(), bank, 30);
  assert.equal((await draw(await newUser(), bank, 30)).restarted, false);
});

test("bank yang terlalu kecil ditolak", async () => {
  const [user, bank] = [await newUser(), await newBank(10)];
  await assert.rejects(draw(user, bank, 30), BankTooSmallError);
});

test("transaksi yang gagal tidak meninggalkan perubahan", async () => {
  const [user, bank] = [await newUser(), await newBank(5)];
  await assert.rejects(
    tx(async () => {
      await drawQuestions(user, bank, 5);
      throw new Error("batal");
    }),
    /batal/,
  );
  const seen = await one<{ n: number }>("SELECT COUNT(*) AS n FROM seen WHERE user_id = $1", user);
  assert.equal(seen!.n, 0);
});

test("drilling per sub-bagian hanya mengambil dan mengulang soal sub-bagian itu", async () => {
  const { id: user } = (await one<{ id: number }>(
    `INSERT INTO users (name, email, password_hash, role, tier_id, created_at)
     VALUES ('Topik', 'topik@contoh.id', 'x', 'user', 3, 0) RETURNING id`,
  ))!;
  const { id: bank } = (await one<{ id: number }>(
    "INSERT INTO banks (kind, name) VALUES ('SKB', 'Uji topik') RETURNING id",
  ))!;
  const ids: Record<string, number[]> = { A: [], B: [] };
  for (const topic of ["A", "A", "B", "B", "B"]) {
    const row = await one<{ id: number }>(
      "INSERT INTO questions (bank_id, topic, text, options, created_at) VALUES ($1, $2, 'x', '[]', 0) RETURNING id",
      bank,
      topic,
    );
    ids[topic].push(row!.id);
  }
  const take = (topic: string) => tx(() => drawQuestions(user, bank, 1, topic));
  await take("B");
  const first = [await take("A"), await take("A")];
  assert.deepEqual(first.flatMap((d) => d.ids).sort(), ids.A.sort());
  const again = await take("A");
  assert.equal(again.restarted, true);
  assert.ok(ids.A.includes(again.ids[0]));
  const seen = await one<{ n: number }>(
    "SELECT COUNT(*) AS n FROM seen WHERE user_id = $1 AND question_id = ANY($2::int[])",
    user,
    ids.B,
  );
  assert.equal(seen!.n, 1);
});
