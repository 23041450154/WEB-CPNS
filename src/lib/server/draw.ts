import { randomInt } from "node:crypto";
import { all, run } from "./db.ts";

export function shuffle<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export class BankTooSmallError extends Error {}

/**
 * Mengambil `count` soal acak yang belum pernah muncul untuk peserta ini.
 * Kalau sisanya kurang, semua sisa dipakai dulu, lalu putaran baru dimulai dan
 * kekurangannya diambil dari soal lain. Hanya soal tambahan itu yang dihitung
 * sudah muncul di putaran baru. Panggil di dalam transaksi yang mengunci peserta.
 */
export async function drawQuestions(
  userId: number,
  bankId: number,
  count: number,
): Promise<{ ids: number[]; restarted: boolean }> {
  const rows = await all<{ id: number; seen: boolean }>(
    `SELECT q.id, s.question_id IS NOT NULL AS seen
     FROM questions q LEFT JOIN seen s ON s.question_id = q.id AND s.user_id = $1
     WHERE q.bank_id = $2 AND q.deleted_at IS NULL`,
    userId,
    bankId,
  );
  if (rows.length < count) throw new BankTooSmallError();

  const markSeen = (ids: number[]) =>
    run(
      `INSERT INTO seen (user_id, question_id, bank_id)
       SELECT $1, id, $2 FROM unnest($3::int[]) AS id ON CONFLICT DO NOTHING`,
      userId,
      bankId,
      ids,
    );
  const fresh = shuffle(rows.filter((r) => !r.seen).map((r) => r.id)).slice(0, count);
  const missing = count - fresh.length;
  if (missing === 0) {
    await markSeen(fresh);
    return { ids: fresh, restarted: false };
  }

  await run("DELETE FROM seen WHERE user_id = $1 AND bank_id = $2", userId, bankId);
  const refill = shuffle(rows.filter((r) => r.seen).map((r) => r.id)).slice(0, missing);
  await markSeen(refill);
  return { ids: shuffle([...fresh, ...refill]), restarted: true };
}
