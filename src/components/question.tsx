"use client";

import type { Option } from "@/lib/types";
import { LETTERS } from "@/lib/format";

export function QuestionImage({ src, alt }: { src: string; alt: string }) {
  return (
    // Ukuran gambar soal tidak diketahui dan bisa berasal dari domain mana pun.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className="max-h-96 min-h-16 max-w-full object-contain" />
  );
}

export function QuestionBody({ text, image }: { text: string; image: string | null }) {
  return (
    <div className="space-y-4 text-[1.0625rem]">
      {text && <p className="soal">{text}</p>}
      {image && <QuestionImage src={image} alt="Gambar soal" />}
    </div>
  );
}

const BUBBLE = "grid size-8 shrink-0 place-items-center rounded-full border-2 text-sm font-bold";

function OptionContent({ option, letter }: { option: Option; letter: string }) {
  return (
    <span className="min-w-0 flex-1 self-center">
      {option.text && <span className="soal block">{option.text}</span>}
      {option.image && <QuestionImage src={option.image} alt={`Gambar opsi ${letter}`} />}
    </span>
  );
}

export function ChoiceList({
  options,
  choice,
  onChoose,
  disabled,
}: {
  options: Option[];
  choice: number | null;
  onChoose: (index: number) => void;
  disabled?: boolean;
}) {
  return (
    <div role="group" aria-label="Pilihan jawaban" className="space-y-2">
      {options.map((option, i) => {
        const chosen = choice === i;
        return (
          <button
            key={i}
            type="button"
            aria-pressed={chosen}
            disabled={disabled}
            onClick={() => onChoose(i)}
            className={`flex w-full items-start gap-3 rounded-control border px-3 py-2.5 text-left transition-colors ${
              chosen ? "border-brand bg-brand-soft" : "border-line hover:border-field"
            }`}
          >
            <span className={`${BUBBLE} ${chosen ? "border-brand bg-brand text-white" : "border-field"}`}>
              {LETTERS[i]}
            </span>
            <OptionContent option={option} letter={LETTERS[i]} />
          </button>
        );
      })}
    </div>
  );
}

/** Opsi setelah kunci dibuka. Untuk TKP setiap opsi menampilkan poinnya. */
export function RevealedOptions({
  options,
  answer,
  choice,
}: {
  options: Option[];
  answer: number | null;
  choice: number | null;
}) {
  const isTkp = answer === null;
  return (
    <ul className="space-y-2">
      {options.map((option, i) => {
        const best = isTkp ? option.points === 5 : i === answer;
        const chosen = i === choice;
        const wrong = chosen && !best && !isTkp;
        const notes = [
          isTkp && `${option.points} poin`,
          !isTkp && best && "Kunci",
          chosen && "Jawabanmu",
        ].filter(Boolean);
        return (
          <li
            key={i}
            className={`flex items-start gap-3 rounded-control border px-3 py-2.5 ${
              best
                ? "border-brand bg-brand-soft"
                : wrong
                  ? "border-danger bg-danger-soft"
                  : chosen
                    ? "border-ink"
                    : "border-line"
            }`}
          >
            <span
              className={`${BUBBLE} ${
                best
                  ? "border-brand bg-brand text-white"
                  : wrong
                    ? "border-danger bg-danger text-white"
                    : chosen
                      ? "border-ink bg-ink text-white"
                      : "border-field"
              }`}
            >
              {LETTERS[i]}
            </span>
            <OptionContent option={option} letter={LETTERS[i]} />
            {notes.length > 0 && (
              <span className="shrink-0 self-center text-right text-sm font-semibold tabular-nums">
                {notes.map((note) => (
                  <span key={String(note)} className="block">
                    {note}
                  </span>
                ))}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function Explanation({ text }: { text: string }) {
  return (
    <div>
      <h3 className="mb-1 font-bold">Pembahasan</h3>
      <p className={`soal ${text ? "" : "text-muted"}`}>
        {text || "Pembahasan untuk soal ini belum ditulis."}
      </p>
    </div>
  );
}
