import type { Bank, BankKind, ExamSettings, Option, Question, Tier, TopicCount } from "../types";
import { all, isDuplicate, one, run, tx } from "./db";
import { ApiError } from "./errors";
import type { QuestionInput } from "./schemas";

export async function getSettings(): Promise<ExamSettings> {
  const row = await one<{ value: ExamSettings }>("SELECT value FROM settings WHERE key = 'exam'");
  return row!.value;
}

export async function saveSettings(settings: ExamSettings) {
  await run("UPDATE settings SET value = $1 WHERE key = 'exam'", JSON.stringify(settings));
}

export const getTiers = () => all<Tier>("SELECT id, name, features FROM tiers ORDER BY id");

export async function saveTiers(tiers: Tier[]) {
  await tx(async () => {
    for (const t of tiers) {
      await run(
        "UPDATE tiers SET name = $1, features = $2 WHERE id = $3",
        t.name,
        JSON.stringify(t.features),
        t.id,
      );
    }
  });
}

const SELECT_BANK = `SELECT b.id, b.kind, b.name, b.description,
  (SELECT COUNT(*) FROM questions q WHERE q.bank_id = b.id AND q.deleted_at IS NULL) AS total
  FROM banks b WHERE b.deleted_at IS NULL`;

export const listBanks = () =>
  all<Bank>(
    `${SELECT_BANK} ORDER BY array_position(ARRAY['TWK', 'TIU', 'TKP', 'SKB'], b.kind), lower(b.name)`,
  );

export async function getBank(id: number): Promise<Bank> {
  const bank = await one<Bank>(`${SELECT_BANK} AND b.id = $1`, id);
  if (!bank) throw new ApiError(404, "Bank soal tidak ditemukan.");
  return bank;
}

/** Jumlah soal SKD per sub-bagian. */
export const listTopics = () =>
  all<TopicCount>(
    `SELECT b.id AS "bankId", b.kind, q.topic, COUNT(*) AS total
     FROM questions q JOIN banks b ON b.id = q.bank_id
     WHERE b.kind <> 'SKB' AND q.deleted_at IS NULL AND q.topic <> ''
     GROUP BY b.id, b.kind, q.topic`,
  );

function explainDuplicate(name: string) {
  return (error: unknown): never => {
    if (isDuplicate(error)) throw new ApiError(409, `Bidang SKB "${name}" sudah ada.`);
    throw error;
  };
}

export async function createSkbBank(name: string, description: string): Promise<Bank> {
  const row = await one<{ id: number }>(
    "INSERT INTO banks (kind, name, description) VALUES ('SKB', $1, $2) RETURNING id",
    name,
    description,
  ).catch(explainDuplicate(name));
  return getBank(row!.id);
}

async function assertSkb(id: number) {
  if ((await getBank(id)).kind !== "SKB") {
    throw new ApiError(400, "Bank TWK, TIU, dan TKP bawaan tidak bisa diubah atau dihapus.");
  }
}

export async function updateSkbBank(id: number, name: string, description: string) {
  await assertSkb(id);
  await run(
    "UPDATE banks SET name = $1, description = $2 WHERE id = $3",
    name,
    description,
    id,
  ).catch(explainDuplicate(name));
}

/** Disembunyikan, bukan dihapus, supaya riwayat peserta tetap bisa dibuka. */
export async function deleteSkbBank(id: number) {
  await assertSkb(id);
  await run("UPDATE banks SET deleted_at = $1 WHERE id = $2", Date.now(), id);
}

export type QuestionRow = {
  id: number;
  bank_id: number;
  topic: string;
  text: string;
  image: string | null;
  options: Option[];
  answer: number | null;
  explanation: string;
};

export function toQuestion(row: QuestionRow): Question {
  return {
    id: row.id,
    bankId: row.bank_id,
    topic: row.topic,
    text: row.text,
    image: row.image,
    options: row.options,
    answer: row.answer,
    explanation: row.explanation,
  };
}

export const PAGE_SIZE = 20;

export async function listQuestions(bankId: number, search: string, page: number) {
  const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
  const where = "bank_id = $1 AND deleted_at IS NULL AND (text ILIKE $2 OR topic ILIKE $2)";
  const count = await one<{ total: number }>(
    `SELECT COUNT(*) AS total FROM questions WHERE ${where}`,
    bankId,
    pattern,
  );
  const rows = await all<QuestionRow>(
    `SELECT * FROM questions WHERE ${where} ORDER BY id DESC LIMIT $3 OFFSET $4`,
    bankId,
    pattern,
    PAGE_SIZE,
    (page - 1) * PAGE_SIZE,
  );
  return { items: rows.map(toQuestion), total: count!.total, pageSize: PAGE_SIZE };
}

export async function getQuestion(id: number): Promise<Question> {
  const row = await one<QuestionRow>("SELECT * FROM questions WHERE id = $1", id);
  if (!row) throw new ApiError(404, "Soal tidak ditemukan.");
  return toQuestion(row);
}

/** Hanya menyimpan poin untuk TKP dan kunci untuk bank lain, supaya datanya tidak ambigu. */
function toParams(kind: BankKind, q: QuestionInput) {
  const isTkp = kind === "TKP";
  const options = q.options.map(({ text, image, points }) =>
    isTkp ? { text, image, points } : { text, image },
  );
  return [q.text, q.image, JSON.stringify(options), q.topic, isTkp ? null : q.answer, q.explanation];
}

/** Menambah soal dan melewati yang isinya sudah ada di bank yang sama. */
export function addQuestions(bank: Bank, questions: QuestionInput[]) {
  return tx(async () => {
    // Dua impor bersamaan ke bank yang sama harus bergantian supaya duplikatnya terdeteksi.
    await run("SELECT 1 FROM banks WHERE id = $1 FOR UPDATE", bank.id);
    let added = 0;
    for (const question of questions) {
      added += await run(
        `INSERT INTO questions (bank_id, text, image, options, topic, answer, explanation, created_at)
         SELECT $1::int, $2::text, $3::text, $4::jsonb, $5::text, $6::int, $7::text, $8::bigint
         WHERE NOT EXISTS (
           SELECT 1 FROM questions WHERE bank_id = $1 AND deleted_at IS NULL
           AND text = $2 AND image IS NOT DISTINCT FROM $3 AND options = $4::jsonb)`,
        bank.id,
        ...toParams(bank.kind, question),
        Date.now(),
      );
    }
    return { added, skipped: questions.length - added };
  });
}

export async function updateQuestion(id: number, kind: BankKind, q: QuestionInput) {
  await run(
    `UPDATE questions SET text = $1, image = $2, options = $3, topic = $4, answer = $5,
     explanation = $6 WHERE id = $7`,
    ...toParams(kind, q),
    id,
  );
}

export async function deleteQuestion(id: number) {
  await getQuestion(id);
  await run("UPDATE questions SET deleted_at = $1 WHERE id = $2", Date.now(), id);
}
