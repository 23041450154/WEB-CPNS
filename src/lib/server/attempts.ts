import { randomUUID } from "node:crypto";
import { isBest, MAX_TKP_POINTS, pointsFor, summarize } from "../scoring";
import type {
  AttemptSummary,
  Bank,
  DrillState,
  ExamItem,
  ExamKind,
  ExamResult,
  Mode,
  ReviewItem,
  RunningExam,
  SectionConfig,
} from "../types";
import { requireFeature, type SessionUser } from "./auth";
import { getBank, getSettings, listBanks, toQuestion, type QuestionRow } from "./banks";
import { all, one, run, tx } from "./db";
import { BankTooSmallError, drawQuestions } from "./draw";
import { ApiError } from "./errors";

/** Kelonggaran untuk jawaban terakhir yang masih di perjalanan saat waktu habis. */
const GRACE_MS = 20_000;

type AttemptRow = {
  id: string;
  user_id: number;
  mode: Mode;
  kind: ExamKind;
  bank_id: number | null;
  title: string;
  sections: SectionConfig[];
  started_at: number;
  deadline_at: number | null;
  finished_at: number | null;
  result: ExamResult | null;
};

type ItemRow = {
  no: number;
  section: SectionConfig["code"];
  question_id: number;
  choice: number | null;
  doubt: boolean;
  points: number;
  best: boolean;
};

export type AnswerPatch = { no: number; choice: number | null; doubt: boolean };

function toSummary(row: AttemptRow): AttemptSummary {
  return {
    id: row.id,
    mode: row.mode,
    kind: row.kind,
    title: row.title,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    result: row.result,
  };
}

async function itemsOf(attemptId: string) {
  const rows = await all<ItemRow & QuestionRow>(
    `SELECT i.*, q.id, q.bank_id, q.topic, q.text, q.image, q.options, q.answer, q.explanation
     FROM attempt_items i JOIN questions q ON q.id = i.question_id
     WHERE i.attempt_id = $1 ORDER BY i.no`,
    attemptId,
  );
  return rows.map((row) => ({ ...row, question: toQuestion(row) }));
}

/** Menilai dan menutup sesi. Panggil di dalam transaksi yang sudah mengunci baris sesinya. */
async function finalize(row: AttemptRow, endedBy: ExamResult["endedBy"]) {
  const graded = (await itemsOf(row.id)).map((item) => {
    const section = row.sections.find((s) => s.code === item.section)!;
    return {
      no: item.no,
      section: item.section,
      choice: item.choice,
      points: pointsFor(item.question, item.choice, section),
      best: isBest(item.question, item.choice, item.section),
    };
  });
  await run(
    `UPDATE attempt_items i SET points = v.points, best = v.best
     FROM unnest($2::int[], $3::int[], $4::boolean[]) AS v(no, points, best)
     WHERE i.attempt_id = $1 AND i.no = v.no`,
    row.id,
    graded.map((g) => g.no),
    graded.map((g) => g.points),
    graded.map((g) => g.best),
  );
  await run(
    "UPDATE attempts SET finished_at = $1, result = $2 WHERE id = $3",
    endedBy === "time" ? row.deadline_at : Date.now(),
    JSON.stringify(summarize(row.sections, graded, endedBy)),
    row.id,
  );
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

async function findAttempt(
  id: string,
  userId: number,
  { mode, lock }: { mode?: Mode; lock?: boolean } = {},
): Promise<AttemptRow> {
  const row = UUID.test(id)
    ? await one<AttemptRow>(
        `SELECT * FROM attempts WHERE id = $1 AND user_id = $2 ${lock ? "FOR UPDATE" : ""}`,
        id,
        userId,
      )
    : undefined;
  if (!row || (mode && row.mode !== mode)) throw new ApiError(404, "Sesi tidak ditemukan.");
  return row;
}

/** Memaksa permintaan bersamaan dari peserta yang sama (misalnya klik ganda) mengantre. */
const lockUser = (userId: number) => run("SELECT 1 FROM users WHERE id = $1 FOR UPDATE", userId);

const isOverdue = (row: AttemptRow) =>
  !row.finished_at && row.deadline_at !== null && Date.now() > row.deadline_at + GRACE_MS;

/** Sesi yang ditinggal sampai waktunya lewat dinilai saat pertama kali diakses lagi. */
async function closeOverdue(userId: number) {
  const overdue = await all<{ id: string }>(
    `SELECT id FROM attempts
     WHERE user_id = $1 AND mode = 'tryout' AND finished_at IS NULL AND deadline_at < $2`,
    userId,
    Date.now() - GRACE_MS,
  );
  for (const { id } of overdue) {
    await tx(async () => {
      const row = await findAttempt(id, userId, { lock: true });
      if (isOverdue(row)) await finalize(row, "time");
    });
  }
}

export async function listAttempts(userId: number, limit = 100): Promise<AttemptSummary[]> {
  await closeOverdue(userId);
  const rows = await all<AttemptRow>(
    "SELECT * FROM attempts WHERE user_id = $1 ORDER BY started_at DESC LIMIT $2",
    userId,
    limit,
  );
  return rows.map(toSummary);
}

export async function runningTryout(userId: number): Promise<AttemptSummary | null> {
  await closeOverdue(userId);
  const row = await one<AttemptRow>(
    "SELECT * FROM attempts WHERE user_id = $1 AND mode = 'tryout' AND finished_at IS NULL",
    userId,
  );
  return row ? toSummary(row) : null;
}

export function assertBankAccess(user: SessionUser, bank: Bank) {
  if (bank.kind === "SKB" && user.skbAccess && !user.skbAccess.includes(bank.id)) {
    throw new ApiError(403, "Bidang SKB ini belum terbuka untuk akunmu. Hubungi admin.");
  }
}

export const canSeeBank = (user: SessionUser, bank: Bank) =>
  bank.kind === "SKB" && (!user.skbAccess || user.skbAccess.includes(bank.id));

export async function skdSections(): Promise<SectionConfig[]> {
  const [{ skd }, banks] = [await getSettings(), await listBanks()];
  const base = (code: "TWK" | "TIU" | "TKP") => {
    const bank = banks.find((b) => b.kind === code)!;
    return { code, name: bank.name, bankId: bank.id };
  };
  return [
    { ...base("TWK"), ...skd.twk },
    { ...base("TIU"), ...skd.tiu },
    { ...base("TKP"), ...skd.tkp, correct: MAX_TKP_POINTS, wrong: 0 },
  ];
}

async function skbSection(bank: Bank): Promise<SectionConfig> {
  const { skb } = await getSettings();
  if (bank.total < skb.minCount) {
    throw new ApiError(
      409,
      `Bank ${bank.name} baru berisi ${bank.total} dari minimal ${skb.minCount} soal.`,
    );
  }
  return {
    code: "SKB",
    name: bank.name,
    bankId: bank.id,
    count: Math.min(bank.total, skb.maxCount),
    passing: skb.passing,
    correct: skb.correct,
    wrong: skb.wrong,
  };
}

export async function startTryout(
  user: SessionUser,
  kind: ExamKind,
  bankId: number | null,
): Promise<string> {
  requireFeature(user, kind === "SKD" ? "skd_tryout" : "skb_tryout");
  await closeOverdue(user.id);

  return tx(async () => {
    await lockUser(user.id);
    const running = await runningTryout(user.id);
    if (running) {
      throw new ApiError(409, `Masih ada sesi "${running.title}" yang berjalan. Selesaikan dulu.`, {
        runningId: running.id,
      });
    }

    const settings = await getSettings();
    let title = "Tryout SKD";
    let sections: SectionConfig[];
    if (kind === "SKD") {
      sections = await skdSections();
    } else {
      const bank = await getBank(bankId ?? 0);
      if (bank.kind !== "SKB") throw new ApiError(400, "Pilih bidang SKB dulu.");
      assertBankAccess(user, bank);
      sections = [await skbSection(bank)];
      title = `Tryout SKB ${bank.name}`;
    }

    const items: { section: string; questionId: number }[] = [];
    for (const section of sections) {
      try {
        const { ids } = await drawQuestions(user.id, section.bankId, section.count);
        items.push(...ids.map((questionId) => ({ section: section.code, questionId })));
      } catch (error) {
        if (!(error instanceof BankTooSmallError)) throw error;
        throw new ApiError(409, `Bank soal ${section.code} belum cukup untuk membuat tryout.`);
      }
    }

    const id = randomUUID();
    const now = Date.now();
    const minutes = (kind === "SKD" ? settings.skd : settings.skb).durationMinutes;
    await run(
      `INSERT INTO attempts (id, user_id, mode, kind, bank_id, title, sections, started_at, deadline_at)
       VALUES ($1, $2, 'tryout', $3, $4, $5, $6, $7, $8)`,
      id,
      user.id,
      kind,
      bankId,
      title,
      JSON.stringify(sections),
      now,
      now + minutes * 60_000,
    );
    await run(
      `INSERT INTO attempt_items (attempt_id, no, section, question_id)
       SELECT $1, no, section, question_id
       FROM unnest($2::text[], $3::int[]) WITH ORDINALITY AS v(section, question_id, no)`,
      id,
      items.map((i) => i.section),
      items.map((i) => i.questionId),
    );
    return id;
  });
}

export async function getTryout(
  id: string,
  userId: number,
): Promise<RunningExam | AttemptSummary> {
  await closeOverdue(userId);
  const row = await findAttempt(id, userId, { mode: "tryout" });
  if (row.finished_at) return toSummary(row);

  const items: ExamItem[] = (await itemsOf(id)).map(({ no, section, choice, doubt, question }) => ({
    no,
    section,
    text: question.text,
    image: question.image,
    // Poin TKP sengaja dibuang di sini supaya kunci tidak terkirim ke peserta.
    options: question.options.map(({ text, image }) => ({ text, image })),
    choice,
    doubt,
  }));
  const sections = row.sections.map(({ code, name, count }) => ({ code, name, count }));
  return { ...toSummary(row), remainingMs: Math.max(0, row.deadline_at! - Date.now()), sections, items };
}

async function writeAnswers(attemptId: string, answers: AnswerPatch[]) {
  if (!answers.length) return;
  const changed = await run(
    `UPDATE attempt_items i SET choice = v.choice, doubt = v.doubt
     FROM unnest($2::int[], $3::int[], $4::boolean[]) AS v(no, choice, doubt), questions q
     WHERE i.attempt_id = $1 AND i.no = v.no AND q.id = i.question_id
       AND (v.choice IS NULL OR v.choice < jsonb_array_length(q.options))`,
    attemptId,
    answers.map((a) => a.no),
    answers.map((a) => a.choice),
    answers.map((a) => a.doubt),
  );
  if (changed !== answers.length) throw new ApiError(400, "Ada jawaban yang tidak valid.");
}

export function saveAnswers(id: string, userId: number, answers: AnswerPatch[]) {
  return tx(async () => {
    const row = await findAttempt(id, userId, { mode: "tryout", lock: true });
    if (row.finished_at || isOverdue(row)) throw new ApiError(409, "Sesi ini sudah berakhir.");
    await writeAnswers(id, answers);
    return { remainingMs: Math.max(0, row.deadline_at! - Date.now()) };
  });
}

export function finishTryout(id: string, userId: number, answers: AnswerPatch[]) {
  return tx(async () => {
    const row = await findAttempt(id, userId, { mode: "tryout", lock: true });
    if (row.finished_at) return;
    if (!isOverdue(row)) await writeAnswers(id, answers);
    await finalize(row, Date.now() >= row.deadline_at! ? "time" : "user");
  });
}

export async function getReview(
  id: string,
  user: SessionUser,
): Promise<{ summary: AttemptSummary; items: ReviewItem[] | null }> {
  await closeOverdue(user.id);
  const row = await findAttempt(id, user.id);
  if (!row.finished_at) throw new ApiError(409, "Sesi ini belum selesai.");
  const allowed = row.mode === "drill" || user.features.includes("pembahasan");
  return {
    summary: toSummary(row),
    items: allowed
      ? (await itemsOf(id)).map(({ no, section, choice, doubt, points, question }) => ({
          no,
          section,
          topic: question.topic,
          text: question.text,
          image: question.image,
          options: question.options,
          answer: question.answer,
          explanation: question.explanation,
          choice,
          doubt,
          points,
        }))
      : null,
  };
}

async function drillSection(bank: Bank): Promise<SectionConfig> {
  if (bank.kind === "SKB") {
    const { correct, wrong } = (await getSettings()).skb;
    return { code: "SKB", name: bank.name, bankId: bank.id, count: 0, passing: null, correct, wrong };
  }
  const section = (await skdSections()).find((s) => s.code === bank.kind)!;
  return { ...section, count: 0, passing: null };
}

async function appendDrillItem(row: AttemptRow): Promise<boolean> {
  const [section] = row.sections;
  try {
    const { ids, restarted } = await drawQuestions(row.user_id, section.bankId, 1, section.topic);
    await run(
      `INSERT INTO attempt_items (attempt_id, no, section, question_id)
       SELECT $1::uuid, COALESCE(MAX(no), 0) + 1, $2::text, $3::int
       FROM attempt_items WHERE attempt_id = $1::uuid`,
      row.id,
      section.code,
      ids[0],
    );
    return restarted;
  } catch (error) {
    if (!(error instanceof BankTooSmallError)) throw error;
    throw new ApiError(409, section.topic ? "Sub-bagian ini belum punya soal." : "Bank soal ini masih kosong.");
  }
}

const lastItem = async (attemptId: string) =>
  (await one<ItemRow & QuestionRow>(
    `SELECT i.*, q.id, q.bank_id, q.topic, q.text, q.image, q.options, q.answer, q.explanation
     FROM attempt_items i JOIN questions q ON q.id = i.question_id
     WHERE i.attempt_id = $1 ORDER BY i.no DESC LIMIT 1`,
    attemptId,
  ))!;

async function drillState(row: AttemptRow, restarted = false): Promise<DrillState> {
  const [section] = row.sections;
  const counts = await one<{ answered: number; correct: number }>(
    `SELECT COUNT(choice) AS answered, COUNT(*) FILTER (WHERE best) AS correct
     FROM attempt_items WHERE attempt_id = $1`,
    row.id,
  );
  const progress = await one<{ total: number; seen: number }>(
    `SELECT COUNT(*) AS total, COUNT(s.question_id) AS seen FROM questions q
     LEFT JOIN seen s ON s.question_id = q.id AND s.user_id = $1
     WHERE q.bank_id = $2 AND q.deleted_at IS NULL AND ($3::text IS NULL OR q.topic = $3)`,
    row.user_id,
    section.bankId,
    section.topic ?? null,
  );
  const last = await lastItem(row.id);
  const revealed = last.choice !== null;
  return {
    id: row.id,
    title: row.title,
    kind: section.code,
    finished: row.finished_at !== null,
    ...counts!,
    ...progress!,
    restarted,
    item: {
      no: last.no,
      topic: last.topic,
      text: last.text,
      image: last.image,
      options: revealed ? last.options : last.options.map(({ text, image }) => ({ text, image })),
      choice: last.choice,
      answer: revealed ? last.answer : null,
      explanation: revealed ? last.explanation : null,
      points: revealed ? last.points : null,
    },
  };
}

function assertDrillAccess(user: SessionUser, bank: Bank) {
  requireFeature(user, bank.kind === "SKB" ? "skb_drill" : "skd_drill");
  assertBankAccess(user, bank);
}

export async function startDrill(
  user: SessionUser,
  bankId: number,
  topic: string | null = null,
): Promise<string> {
  const bank = await getBank(bankId);
  assertDrillAccess(user, bank);
  return tx(async () => {
    await lockUser(user.id);
    const open = await one<{ id: string }>(
      `SELECT id FROM attempts WHERE user_id = $1 AND mode = 'drill' AND bank_id = $2
       AND finished_at IS NULL AND sections->0->>'topic' IS NOT DISTINCT FROM $3::text`,
      user.id,
      bankId,
      topic,
    );
    if (open) return open.id;

    const id = randomUUID();
    await run(
      `INSERT INTO attempts (id, user_id, mode, kind, bank_id, title, sections, started_at)
       VALUES ($1, $2, 'drill', $3, $4, $5, $6, $7)`,
      id,
      user.id,
      bank.kind === "SKB" ? "SKB" : "SKD",
      bankId,
      `Drilling ${bank.kind === "SKB" ? `SKB ${bank.name}` : bank.kind}${topic ? `: ${topic}` : ""}`,
      JSON.stringify([{ ...(await drillSection(bank)), topic }]),
      Date.now(),
    );
    await appendDrillItem(await findAttempt(id, user.id));
    return id;
  });
}

export const getDrill = async (id: string, userId: number) =>
  drillState(await findAttempt(id, userId, { mode: "drill" }));

async function openDrill(id: string, userId: number) {
  const row = await findAttempt(id, userId, { mode: "drill", lock: true });
  if (row.finished_at) throw new ApiError(409, "Drilling ini sudah diakhiri.");
  return row;
}

export function answerDrill(
  id: string,
  userId: number,
  no: number,
  choice: number,
): Promise<DrillState> {
  return tx(async () => {
    const row = await openDrill(id, userId);
    const item = await lastItem(id);
    // Jawaban pertama yang berlaku, karena pembahasan sudah terlihat setelahnya.
    if (item.no !== no || item.choice !== null) return drillState(row);
    if (choice >= item.options.length) throw new ApiError(400, "Pilihan tidak valid.");
    const [section] = row.sections;
    await run(
      "UPDATE attempt_items SET choice = $1, points = $2, best = $3 WHERE attempt_id = $4 AND no = $5",
      choice,
      pointsFor(item, choice, section),
      isBest(item, choice, section.code),
      id,
      no,
    );
    return drillState(row);
  });
}

export function nextDrill(user: SessionUser, id: string): Promise<DrillState> {
  return tx(async () => {
    await lockUser(user.id);
    const row = await openDrill(id, user.id);
    assertDrillAccess(user, await getBank(row.bank_id!));
    if ((await lastItem(id)).choice === null) return drillState(row);
    return drillState(row, await appendDrillItem(row));
  });
}

/** Mengembalikan false kalau tidak ada soal yang dijawab, dan sesinya dibuang. */
export function finishDrill(id: string, userId: number): Promise<boolean> {
  return tx(async () => {
    await lockUser(userId);
    const row = await findAttempt(id, userId, { mode: "drill", lock: true });
    if (row.finished_at) return true;
    const last = await lastItem(id);
    if (last.choice === null) {
      // Soal terakhir belum dikerjakan, jadi dikembalikan ke bank.
      await run("DELETE FROM attempt_items WHERE attempt_id = $1 AND no = $2", id, last.no);
      await run("DELETE FROM seen WHERE user_id = $1 AND question_id = $2", userId, last.question_id);
      if (last.no === 1) {
        await run("DELETE FROM attempts WHERE id = $1", id);
        return false;
      }
    }
    await finalize(row, "user");
    return true;
  });
}
