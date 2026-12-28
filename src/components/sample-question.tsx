"use client";

import { useState } from "react";
import { ChoiceList, Explanation, RevealedOptions } from "@/components/question";
import type { Option } from "@/lib/types";

type Sample = { kind: "TWK" | "TIU" | "TKP"; topic: string; text: string; options: Option[]; answer: number | null; explanation: string };

const opsi = (list: string[], points?: number[]): Option[] =>
  list.map((text, i) => ({ text, image: null, ...(points && { points: points[i] }) }));

const SAMPLES: Sample[] = [
  {
    kind: "TWK",
    topic: "Nasionalisme",
    text: "Sikap yang menunjukkan nasionalisme di era digital adalah ...",
    options: opsi([
      "memblokir semua situs dari luar negeri",
      "membagikan karya anak bangsa disertai sumber yang benar",
      "menganggap semua produk asing buruk",
      "hanya berteman dengan orang sedaerah",
      "menghindari media sosial",
    ]),
    answer: 1,
    explanation: "Nasionalisme tampak dari dukungan nyata pada karya bangsa. Menolak semua yang asing atau membatasi pergaulan justru bertentangan dengan sikap terbuka Pancasila.",
  },
  {
    kind: "TIU",
    topic: "Deret Angka",
    text: "4, 7, 13, 25, 49, ...\n\nBilangan berikutnya adalah ...",
    options: opsi(["73", "89", "95", "97", "98"]),
    answer: 3,
    explanation: "Selisihnya 3, 6, 12, 24, selalu dua kali lipat. Selisih berikutnya 48, jadi 49 + 48 = 97.",
  },
  {
    kind: "TKP",
    topic: "Pelayanan Publik",
    text: "Seorang warga salah mengambil nomor antrean dan sudah menunggu satu jam. Sikap Anda ...",
    options: opsi(
      [
        "Memintanya mengambil nomor baru",
        "Mengarahkannya ke loket yang benar",
        "Mengantarnya ke loket yang benar, menjelaskan keadaannya kepada petugas, dan mengusulkan petunjuk yang lebih jelas",
        "Mengantarnya ke loket yang benar dan meminta maaf",
        "Menjelaskan bahwa petunjuk sudah terpasang",
      ],
      [2, 3, 5, 4, 1],
    ),
    answer: null,
    explanation: "Pada TKP semua opsi bernilai 1 sampai 5. Nilai tertinggi menyelesaikan masalah warga sekaligus mencegahnya terulang.",
  },
];

export function SampleQuestion() {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const sample = SAMPLES[index];

  return (
    <div className="sheet p-4 sm:p-6">
      <div role="group" aria-label="Pilih contoh soal" className="mb-5 flex gap-2">
        {SAMPLES.map((s, i) => (
          <button
            key={s.kind}
            type="button"
            aria-pressed={i === index}
            className={`btn flex-1 sm:flex-none ${i === index ? "btn-primary" : "btn-plain"}`}
            onClick={() => {
              setIndex(i);
              setChoice(null);
            }}
          >
            {s.kind}
          </button>
        ))}
      </div>
      <p className="mb-2 text-sm text-muted">{sample.topic}</p>
      <p className="soal mb-4 text-[1.0625rem]">{sample.text}</p>
      {choice === null ? (
        <ChoiceList options={sample.options} choice={null} onChoose={setChoice} />
      ) : (
        <div className="space-y-4" role="status">
          <RevealedOptions options={sample.options} answer={sample.answer} choice={choice} />
          <Explanation text={sample.explanation} />
          <button type="button" className="btn btn-plain" onClick={() => setChoice(null)}>
            Jawab ulang
          </button>
        </div>
      )}
    </div>
  );
}
