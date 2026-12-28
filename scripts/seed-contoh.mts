// Mengisi bank soal dengan soal contoh supaya alur tryout bisa dicoba sebelum soal asli diimpor.
// Semua soal berlabel [CONTOH]. Jalankan: npm run seed:contoh
import { closePool, one, run, tx } from "../src/lib/server/db.ts";

const COUNTS = { TWK: 40, TIU: 45, TKP: 55, SKB: 100 };

type Row = { topic: string; text: string; options: object[]; answer: number | null; explanation: string };

const choice = (text: string) => ({ text, image: null });

function arithmetic(n: number, topic: string): Row {
  const a = 12 + n;
  const b = 3 + (n % 7);
  const right = a * b;
  const answer = n % 5;
  const options = Array.from({ length: 5 }, (_, i) => choice(String(right + (i - answer) * b)));
  return {
    topic,
    text: `[CONTOH ${n}] Hasil dari ${a} × ${b} adalah ...`,
    options,
    answer,
    explanation: `${a} × ${b} = ${right}, jadi jawabannya ${"ABCDE"[answer]}.`,
  };
}

function attitude(n: number): Row {
  const levels = ["Mengabaikannya", "Menunggu perintah", "Menyampaikan ke rekan", "Membantu seperlunya", "Membantu sampai tuntas"];
  const options = levels.map((_, i) => {
    const points = ((i + n) % 5) + 1;
    return { ...choice(levels[points - 1]), points };
  });
  return {
    topic: "Pelayanan Publik",
    text: `[CONTOH ${n}] Warga nomor antrean ${n} kesulitan mengisi formulir layanan. Sikap Anda ...`,
    options,
    answer: null,
    explanation: "Membantu sampai tuntas bernilai 5 karena paling mencerminkan orientasi pelayanan.",
  };
}

async function fill(bankId: number, rows: Row[]) {
  for (const r of rows) {
    await run(
      `INSERT INTO questions (bank_id, topic, text, options, answer, explanation, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      bankId, r.topic, r.text, JSON.stringify(r.options), r.answer, r.explanation, Date.now(),
    );
  }
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const bankId = async (kind: string) =>
  (await one<{ id: number }>("SELECT id FROM banks WHERE kind = $1", kind))!.id;

if (await one("SELECT 1 FROM questions WHERE deleted_at IS NULL LIMIT 1")) {
  console.log("Bank soal sudah berisi soal. Tidak ada yang diubah.");
} else {
  await tx(async () => {
    await fill(await bankId("TWK"), range(COUNTS.TWK).map((n) => arithmetic(n, "Contoh TWK")));
    await fill(await bankId("TIU"), range(COUNTS.TIU).map((n) => arithmetic(n + 100, "Numerik Berhitung")));
    await fill(await bankId("TKP"), range(COUNTS.TKP).map(attitude));
    const skb = await one<{ id: number }>(
      "INSERT INTO banks (kind, name, description) VALUES ('SKB', 'Contoh Bidang', 'Soal contoh, boleh dihapus.') RETURNING id",
    );
    await fill(skb!.id, range(COUNTS.SKB).map((n) => arithmetic(n + 200, "Contoh SKB")));
  });
  console.log("Soal contoh sudah ditambahkan ke TWK, TIU, TKP, dan SKB Contoh Bidang.");
}
await closePool();
