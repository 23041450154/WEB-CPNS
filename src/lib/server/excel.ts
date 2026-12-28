import ExcelJS from "exceljs";
import type { Bank, BankKind } from "../types";
import { ApiError } from "./errors";
import { questionInput, type QuestionInput } from "./schemas";

const LETTERS = ["A", "B", "C", "D", "E"] as const;
const MAX_ROWS = 1000;
const IMAGE_NAME = /^[^\\/]+\.(png|jpe?g|gif|webp)$/i;

const TOPICS: Record<BankKind, string[]> = {
  TWK: ["Nasionalisme", "Integritas", "Bela Negara", "Pilar Negara", "Bahasa Indonesia"],
  TIU: [
    "Verbal Analogi",
    "Verbal Silogisme",
    "Verbal Analitis",
    "Numerik Berhitung",
    "Numerik Deret Angka",
    "Numerik Perbandingan",
    "Numerik Soal Cerita",
    "Figural",
  ],
  TKP: [
    "Pelayanan Publik",
    "Jejaring Kerja",
    "Sosial Budaya",
    "Teknologi Informasi dan Komunikasi",
    "Profesionalisme",
    "Anti Radikalisme",
  ],
  SKB: [],
};

type Column = { header: string; width: number };

function columns(kind: BankKind): Column[] {
  const options = LETTERS.flatMap((l) => [
    { header: `Opsi ${l}`, width: 32 },
    ...(kind === "TKP" ? [{ header: `Poin ${l}`, width: 9 }] : []),
  ]);
  return [
    { header: "Materi", width: 24 },
    { header: "Soal", width: 60 },
    { header: "Gambar Soal", width: 20 },
    ...options,
    ...(kind === "TKP" ? [] : [{ header: "Kunci", width: 9 }]),
    { header: "Pembahasan", width: 60 },
  ];
}

const sheetName = (kind: BankKind) => `Soal ${kind}`;

const EXAMPLES: Record<BankKind, Record<string, string>> = {
  TWK: {
    Materi: "Pilar Negara",
    Soal: "Sila pertama Pancasila dilambangkan dengan ...",
    "Opsi A": "Bintang",
    "Opsi B": "Rantai",
    "Opsi C": "Pohon beringin",
    "Opsi D": "Kepala banteng",
    "Opsi E": "Padi dan kapas",
    Kunci: "A",
    Pembahasan: "Sila Ketuhanan Yang Maha Esa dilambangkan dengan bintang.",
  },
  TIU: {
    Materi: "Numerik Deret Angka",
    Soal: "2, 4, 8, 16, ...",
    "Opsi A": "18",
    "Opsi B": "24",
    "Opsi C": "30",
    "Opsi D": "32",
    "Opsi E": "36",
    Kunci: "D",
    Pembahasan: "Setiap suku dikali 2, jadi 16 × 2 = 32.",
  },
  TKP: {
    Materi: "Pelayanan Publik",
    Soal: "Seorang warga datang lima menit sebelum loket tutup. Sikap Anda ...",
    "Opsi A": "Memintanya kembali besok",
    "Poin A": "1",
    "Opsi B": "Melayaninya sampai selesai",
    "Poin B": "5",
    "Opsi C": "Melayani jika berkasnya sedikit",
    "Poin C": "3",
    "Opsi D": "Menerima berkasnya untuk diproses besok",
    "Poin D": "4",
    "Opsi E": "Mengarahkannya ke rekan lain",
    "Poin E": "2",
    Pembahasan: "Melayani sampai tuntas paling mencerminkan orientasi pelayanan.",
  },
  SKB: {
    Materi: "Subbidang (boleh dikosongkan)",
    Soal: "Tulis pertanyaan di sini",
    "Opsi A": "Pilihan pertama",
    "Opsi B": "Pilihan kedua",
    "Opsi C": "Pilihan ketiga",
    "Opsi D": "Pilihan keempat",
    "Opsi E": "Pilihan kelima (boleh kosong)",
    Kunci: "B",
    Pembahasan: "Alasan kunci jawaban",
  },
};

export async function buildTemplate(bank: Bank): Promise<Buffer> {
  const { kind } = bank;
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet(sheetName(kind), { views: [{ state: "frozen", ySplit: 1 }] });
  const cols = columns(kind);
  // Format teks mencegah Excel mengubah "1/2" menjadi tanggal atau "25%" menjadi 0,25.
  sheet.columns = cols.map((c) => ({
    header: c.header,
    width: c.width,
    style: { numFmt: "@", alignment: { wrapText: true, vertical: "top" } },
  }));
  sheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF14513F" } };
  });

  cols.forEach(({ header }, index) => {
    const list = header === "Kunci" ? LETTERS : header.startsWith("Poin") ? [1, 2, 3, 4, 5] : null;
    if (!list) return;
    for (let row = 2; row <= MAX_ROWS + 1; row++) {
      sheet.getCell(row, index + 1).dataValidation = {
        type: "list",
        allowBlank: true,
        formulae: [`"${list.join(",")}"`],
        showErrorMessage: true,
        error: `Isi dengan salah satu: ${list.join(", ")}`,
      };
    }
  });

  const guide = book.addWorksheet("Petunjuk");
  guide.columns = [{ width: 24 }, { width: 90 }];
  const rows: [string, string][] = [
    [`Template ${kind}`, `Untuk bank soal ${bank.name}. Isi soal di lembar "${sheetName(kind)}", mulai baris 2.`],
    ["Materi", TOPICS[kind].length ? `Boleh kosong. Contoh: ${TOPICS[kind].join(", ")}.` : "Boleh kosong."],
    ["Soal", "Teks pertanyaan. Boleh kosong kalau soalnya hanya berupa gambar."],
    ["Gambar Soal", "Nama file, misalnya figural-01.png. Pilih file gambarnya bersamaan saat mengimpor."],
    [
      "Opsi A sampai E",
      kind !== "SKB"
        ? "Teks jawaban. Untuk opsi bergambar, isi dengan nama file, misalnya 01-a.png."
        : "Teks jawaban atau nama file gambar. Opsi E boleh dikosongkan kalau soal hanya punya 4 opsi.",
    ],
    kind === "TKP"
      ? ["Poin A sampai E", "Angka 1 sampai 5, masing-masing dipakai sekali. 5 untuk jawaban paling tepat."]
      : ["Kunci", "Satu huruf: A, B, C, D, atau E."],
    ["Pembahasan", "Muncul saat drilling dan di halaman hasil tryout."],
    ["", ""],
    ["Contoh isian", ""],
    ...Object.entries(EXAMPLES[kind]),
  ];
  for (const row of rows) guide.addRow(row).alignment = { wrapText: true, vertical: "top" };
  guide.getColumn(1).font = { bold: true };

  return Buffer.from(await book.xlsx.writeBuffer());
}

function cellText(cell: ExcelJS.Cell): string {
  const { value } = cell;
  if (value instanceof Date) {
    throw new Error("terbaca sebagai tanggal, ubah format selnya menjadi Teks lalu isi ulang");
  }
  if (typeof value === "number" && cell.numFmt?.includes("%")) {
    return `${Number((value * 100).toPrecision(12))}%`;
  }
  return cell.text.trim();
}

export type ImportError = { row: number; message: string };

/** Menolak seluruh file kalau ada baris yang salah, supaya admin tidak perlu melacak baris mana yang sudah masuk. */
export async function parseQuestions(
  bank: Bank,
  file: ArrayBuffer,
  images: Record<string, string>,
): Promise<QuestionInput[]> {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(file).catch(() => {
    throw new ApiError(400, "File tidak terbaca. Pastikan formatnya .xlsx.");
  });
  const sheet = book.getWorksheet(sheetName(bank.kind));
  if (!sheet) {
    throw new ApiError(
      400,
      `Lembar "${sheetName(bank.kind)}" tidak ada. Pakai template ${bank.kind}, bukan template bank lain.`,
    );
  }

  const positions = new Map<string, number>();
  sheet.getRow(1).eachCell((cell, col) => positions.set(cell.text.trim().toLowerCase(), col));
  const missing = columns(bank.kind).filter((c) => !positions.has(c.header.toLowerCase()));
  if (missing.length) {
    throw new ApiError(400, `Kolom hilang: ${missing.map((c) => c.header).join(", ")}. Unduh ulang templatenya.`);
  }

  const imageByName = new Map(Object.entries(images).map(([name, url]) => [name.toLowerCase(), url]));
  const resolveImage = (value: string) => {
    if (/^https:\/\//i.test(value)) return value;
    const url = imageByName.get(value.toLowerCase());
    if (!url) throw new Error(`gambar "${value}" belum ikut dipilih saat impor`);
    return url;
  };

  const schema = questionInput(bank.kind);
  const questions: QuestionInput[] = [];
  const errors: ImportError[] = [];

  sheet.eachRow((row, number) => {
    if (number === 1) return;
    try {
      const read = (header: string) => {
        try {
          return cellText(row.getCell(positions.get(header.toLowerCase())!));
        } catch (error) {
          throw new Error(`Kolom ${header} ${(error as Error).message}.`);
        }
      };
      const values = columns(bank.kind).map((c) => read(c.header));
      if (values.every((v) => !v)) return;

      const imageFor = (header: string, value: string) => {
        try {
          return resolveImage(value);
        } catch (error) {
          throw new Error(`Kolom ${header}: ${(error as Error).message}.`);
        }
      };

      const options = LETTERS.map((letter) => {
        const value = read(`Opsi ${letter}`);
        const isImage = IMAGE_NAME.test(value);
        return {
          text: isImage ? "" : value,
          image: isImage ? imageFor(`Opsi ${letter}`, value) : null,
          ...(bank.kind === "TKP" ? { points: Number(read(`Poin ${letter}`)) } : {}),
        };
      });
      if (bank.kind === "SKB" && !options[4].text && !options[4].image) options.pop();

      const image = read("Gambar Soal");
      const key = bank.kind === "TKP" ? "" : read("Kunci").toUpperCase();
      const result = schema.safeParse({
        topic: read("Materi"),
        text: read("Soal"),
        image: image ? imageFor("Gambar Soal", image) : null,
        options,
        answer: bank.kind === "TKP" ? null : LETTERS.indexOf(key as (typeof LETTERS)[number]),
        explanation: read("Pembahasan"),
      });
      if (result.success) {
        questions.push(result.data);
        return;
      }
      const badPoints = result.error.issues.some((i) => i.path.at(-1) === "points");
      errors.push({
        row: number,
        message: badPoints ? "Poin opsi harus angka 1 sampai 5." : result.error.issues[0].message,
      });
    } catch (error) {
      errors.push({ row: number, message: (error as Error).message });
    }
  });

  if (errors.length) {
    throw new ApiError(422, `${errors.length} baris perlu diperbaiki. Belum ada soal yang disimpan.`, { errors });
  }
  if (!questions.length) throw new ApiError(400, `Lembar "${sheetName(bank.kind)}" masih kosong.`);
  if (questions.length > MAX_ROWS) throw new ApiError(400, `Maksimal ${MAX_ROWS} soal per file.`);
  return questions;
}
