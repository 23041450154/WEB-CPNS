import { z } from "zod";
import { FEATURE_KEYS } from "../types";
import { MAX_TKP_POINTS } from "../scoring";

/** Pengenal login: email, atau username seperti "admin". */
export const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(200, "Email atau username terlalu panjang.")
  .refine(
    (value) => /^[a-z0-9._-]{3,50}$/.test(value) || z.email().safeParse(value).success,
    "Isi email yang valid atau username (minimal 3 karakter, tanpa spasi).",
  );
export const password = z
  .string()
  .min(8, "Kata sandi minimal 8 karakter.")
  .max(200, "Kata sandi terlalu panjang.");

const feature = z.enum(FEATURE_KEYS);

export const userInput = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi.").max(100),
  email,
  role: z.enum(["admin", "user"]),
  tierId: z.int().min(1).max(3),
  expiresOn: z.iso.date("Tanggal masa aktif tidak valid.").nullable(),
  isActive: z.boolean(),
  features: z.array(feature).nullable(),
  skbAccess: z.array(z.int()).nullable(),
});

const imageRef = z
  .string()
  .regex(/^(\/api\/files\/[\w.-]+|https:\/\/\S+)$/, "Alamat gambar tidak valid.")
  .nullable();

const option = z.object({
  text: z.string().trim().max(5000),
  image: imageRef,
  points: z.int().min(1).max(MAX_TKP_POINTS).optional(),
});

const base = z.object({
  topic: z.string().trim().max(200),
  text: z.string().trim().max(20_000),
  image: imageRef,
  options: z.array(option),
  answer: z.int().nullable(),
  explanation: z.string().trim().max(20_000),
});

/** Aturan soal yang sama dipakai form admin dan impor Excel. */
export function questionInput(kind: string) {
  return base.superRefine((q, ctx) => {
    const problem = (message: string) => ctx.addIssue({ code: "custom", message });
    if (!q.text && !q.image) problem("Soal wajib berisi teks atau gambar.");
    if (q.options.some((o) => !o.text && !o.image)) problem("Ada opsi yang masih kosong.");
    if (kind === "TKP") {
      if (q.options.length !== 5) problem("Soal TKP wajib punya 5 opsi (A sampai E).");
      const points = q.options.map((o) => o.points).sort();
      if (points.join() !== "1,2,3,4,5") {
        problem("Poin opsi TKP harus memakai 1, 2, 3, 4, dan 5, masing-masing sekali.");
      }
    } else {
      if (q.options.length < 4 || q.options.length > 5) problem("Soal wajib punya 4 atau 5 opsi.");
      if (q.answer === null || q.answer < 0 || q.answer >= q.options.length) {
        problem("Kunci jawaban harus menunjuk opsi yang terisi.");
      }
    }
  });
}
export type QuestionInput = z.infer<typeof base>;

const minutes = z.int().min(1, "Durasi minimal 1 menit.").max(600, "Durasi maksimal 600 menit.");
const count = z.int().min(1, "Jumlah soal minimal 1.").max(300, "Jumlah soal maksimal 300.");
const passing = z.int().min(0, "Passing grade tidak boleh negatif.");
const correct = z.int().min(1, "Poin benar minimal 1.").max(100);
const wrong = z.int().min(-100).max(0, "Poin salah maksimal 0.");

const skdSection = z
  .object({ count, passing, correct, wrong })
  .refine((s) => s.passing <= s.count * s.correct, "Passing grade melebihi nilai maksimal subtest.");

export const settingsInput = z.object({
  skd: z.object({
    durationMinutes: minutes,
    twk: skdSection,
    tiu: skdSection,
    tkp: z
      .object({ count, passing })
      .refine(
        (s) => s.passing <= s.count * MAX_TKP_POINTS,
        "Passing grade TKP melebihi nilai maksimal subtest.",
      ),
  }),
  skb: z
    .object({
      durationMinutes: minutes,
      minCount: count,
      maxCount: count,
      passing: passing.nullable(),
      correct,
      wrong,
    })
    .refine((s) => s.minCount <= s.maxCount, "Jumlah soal minimal SKB melebihi jumlah maksimal.")
    .refine(
      (s) => s.passing === null || s.passing <= s.minCount * s.correct,
      "Passing grade SKB tidak bisa dicapai dengan jumlah soal minimal.",
    ),
});

export const tiersInput = z
  .array(
    z.object({
      id: z.int().min(1).max(3),
      name: z.string().trim().min(1, "Nama tier wajib diisi.").max(40),
      features: z.array(feature),
    }),
  )
  .length(3);

export const answersInput = z.object({
  answers: z
    .array(
      z.object({
        no: z.int().min(1),
        choice: z.int().min(0).max(4).nullable(),
        doubt: z.boolean(),
      }),
    )
    .max(300),
});

export const bankInput = z.object({
  name: z.string().trim().min(1, "Nama bidang wajib diisi.").max(100),
  description: z.string().trim().max(500).default(""),
});
