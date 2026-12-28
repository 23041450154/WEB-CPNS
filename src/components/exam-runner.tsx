"use client";

import { useEffect, useRef, useState } from "react";
import { ChoiceList, QuestionBody } from "@/components/question";
import { Confirm, Dialog, Notice } from "@/components/ui";
import { formatClock, LETTERS } from "@/lib/format";
import type { ExamItem, RunningExam } from "@/lib/types";
import { useExam, type Answer, type SyncState } from "@/lib/use-exam";

const LOW_TIME_MS = 5 * 60_000;

const SYNC_TEXT: Record<SyncState, string> = {
  saved: "Jawaban tersimpan",
  saving: "Menyimpan…",
  offline: "Koneksi putus. Jawaban disimpan di perangkat ini dan dikirim ulang otomatis.",
  loggedOut: "Sesi login berakhir. Masuk lagi di tab lain, lalu kembali ke sini.",
};

export function ExamRunner({ exam }: { exam: RunningExam }) {
  const { answers, update, remainingMs, timeUp, sync, finish, finishing, finishError } = useExam(exam);
  const [index, setIndex] = useState(0);
  const [panel, setPanel] = useState<"numbers" | "finish" | null>(null);
  const questionRef = useRef<HTMLDivElement>(null);

  const { items, sections } = exam;
  const item = items[index];
  const answer = answers[item.no];
  const isLast = index === items.length - 1;

  function goTo(next: number) {
    if (next < 0 || next >= items.length) return;
    setIndex(next);
    setPanel(null);
    window.scrollTo({ top: 0 });
    questionRef.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (panel || timeUp || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const key = e.key.toUpperCase();
      const option = LETTERS.indexOf(key);
      if (option >= 0 && option < item.options.length) update(item.no, { choice: option });
      else if (key === "R") update(item.no, { doubt: !answer.doubt });
      else if (e.key === "ArrowRight") goTo(index + 1);
      else if (e.key === "ArrowLeft") goTo(index - 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const firstOf = (code: string) => items.findIndex((i) => i.section === code);
  const numbers = (
    <NumberGrid items={items} sections={sections} answers={answers} current={item.no} onPick={goTo} />
  );

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-sheet">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2 sm:px-6">
          <h1 className="min-w-0 flex-1 truncate font-bold">{exam.title}</h1>
          <p
            role="timer"
            aria-label="Sisa waktu"
            className={`rounded-control px-3 py-1.5 text-lg font-bold tabular-nums sm:text-xl ${
              remainingMs <= LOW_TIME_MS ? "bg-danger text-white" : "bg-page"
            }`}
          >
            {formatClock(remainingMs)}
          </p>
          <button type="button" className="btn btn-plain px-3 sm:px-4" onClick={() => setPanel("finish")}>
            Akhiri
          </button>
        </div>
        {sections.length > 1 && (
          <nav aria-label="Subtest" className="mx-auto flex max-w-6xl px-4 sm:px-6">
            {sections.map((s) => {
              const own = items.filter((i) => i.section === s.code);
              const filled = own.filter((i) => answers[i.no].choice !== null).length;
              const active = s.code === item.section;
              return (
                <button
                  key={s.code}
                  type="button"
                  title={s.name}
                  aria-current={active ? "true" : undefined}
                  onClick={() => !active && goTo(firstOf(s.code))}
                  className={`min-h-11 flex-1 border-b-3 px-3 sm:flex-none sm:px-6 ${
                    active ? "border-brand font-bold text-brand" : "border-transparent text-muted hover:text-ink"
                  }`}
                >
                  {s.code}{" "}
                  <span className="text-sm font-normal tabular-nums">
                    {filled}/{own.length}
                  </span>
                </button>
              );
            })}
          </nav>
        )}
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 items-start gap-6 px-4 py-4 sm:px-6 lg:grid-cols-[1fr_19rem] lg:py-6">
        <main>
          <div ref={questionRef} tabIndex={-1} className="sheet p-4 outline-none sm:p-6">
            <div className="mb-4 flex min-h-8 items-center justify-between gap-3">
              <h2 className="font-bold">
                Soal {item.no} <span className="font-normal text-muted">dari {items.length}</span>
              </h2>
              {answer.choice !== null && (
                <button
                  type="button"
                  className="-my-2 min-h-11 px-1 text-sm text-muted underline underline-offset-4 hover:text-ink"
                  onClick={() => update(item.no, { choice: null })}
                >
                  Hapus jawaban
                </button>
              )}
            </div>
            <div className="space-y-6">
              <QuestionBody text={item.text} image={item.image} />
              <ChoiceList
                options={item.options}
                choice={answer.choice}
                onChoose={(choice) => update(item.no, { choice })}
                disabled={timeUp}
              />
            </div>
          </div>
          <p
            role="status"
            className={`mt-3 text-sm ${
              sync === "offline" || sync === "loggedOut" ? "font-semibold text-danger" : "text-muted"
            }`}
          >
            {SYNC_TEXT[sync]}
          </p>
          <p className="mt-1 text-sm text-muted max-lg:hidden">
            Pintasan: A sampai E untuk menjawab, R untuk ragu-ragu, panah kiri dan kanan untuk pindah soal.
          </p>
        </main>

        <aside
          aria-label="Daftar nomor soal"
          className="sheet sticky top-32 max-h-[calc(100dvh-14rem)] overflow-y-auto p-4 max-lg:hidden"
        >
          {numbers}
        </aside>
      </div>

      <div className="sticky bottom-0 z-10 border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-6xl gap-1.5 px-2 py-2.5 max-sm:*:flex-auto max-sm:*:px-1 max-sm:*:text-sm sm:gap-2 sm:px-6">
          <button type="button" className="btn btn-plain" disabled={index === 0} onClick={() => goTo(index - 1)}>
            <span className="sm:hidden">Kembali</span>
            <span className="max-sm:hidden">Sebelumnya</span>
          </button>
          <button
            type="button"
            aria-pressed={answer.doubt}
            className={`btn ${
              answer.doubt ? "border-doubt bg-doubt text-ink" : "border-doubt bg-sheet text-ink"
            }`}
            onClick={() => update(item.no, { doubt: !answer.doubt })}
          >
            Ragu-ragu
          </button>
          <button type="button" className="btn btn-plain lg:hidden" onClick={() => setPanel("numbers")}>
            Nomor
          </button>
          <button
            type="button"
            className="btn btn-primary sm:ml-auto sm:px-6 lg:mr-[20.5rem]"
            onClick={() => (isLast ? setPanel("finish") : goTo(index + 1))}
          >
            {isLast ? "Selesai" : "Berikutnya"}
          </button>
        </div>
      </div>

      {panel === "numbers" && !timeUp && (
        <Dialog title="Pilih nomor" onClose={() => setPanel(null)}>
          {numbers}
        </Dialog>
      )}
      {panel === "finish" && !timeUp && (
        <Confirm
          title="Akhiri sesi?"
          confirmLabel={finishing ? "Menghitung nilai…" : "Akhiri dan lihat nilai"}
          busy={finishing}
          error={finishError}
          onClose={() => setPanel(null)}
          onConfirm={finish}
        >
          <FinishSummary items={items} answers={answers} onPick={goTo} />
        </Confirm>
      )}
      {timeUp && (
        <Dialog title="Waktu habis" onClose={() => {}}>
          {finishError ? (
            <Notice tone="error">{finishError} Mencoba mengirim lagi…</Notice>
          ) : (
            <p role="status">Mengirim jawaban dan menghitung nilaimu…</p>
          )}
        </Dialog>
      )}
    </div>
  );
}

function NumberGrid({
  items,
  sections,
  answers,
  current,
  onPick,
}: {
  items: ExamItem[];
  sections: RunningExam["sections"];
  answers: Record<number, Answer>;
  current: number;
  onPick: (index: number) => void;
}) {
  const style = ({ choice, doubt }: Answer) =>
    doubt
      ? "border-doubt bg-doubt text-ink"
      : choice !== null
        ? "border-brand bg-brand text-white"
        : "border-field bg-sheet hover:border-ink";
  const status = ({ choice, doubt }: Answer) =>
    [choice === null ? "belum dijawab" : "sudah dijawab", doubt && "ragu-ragu"].filter(Boolean).join(", ");

  return (
    <div className="space-y-5">
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {[
          ["bg-brand border-brand", "Dijawab"],
          ["bg-doubt border-doubt", "Ragu-ragu"],
          ["border-field", "Kosong"],
        ].map(([color, label]) => (
          <li key={label} className="flex items-center gap-2">
            <span className={`size-3.5 rounded-full border-2 ${color}`} />
            {label}
          </li>
        ))}
      </ul>
      {sections.map((s) => (
        <div key={s.code}>
          <h3 className="mb-2 text-sm font-bold">{s.code === "SKB" ? s.name : s.code}</h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2 lg:grid-cols-6 lg:gap-1.5">
            {items.map((item, i) =>
              item.section !== s.code ? null : (
                <button
                  key={item.no}
                  type="button"
                  aria-label={`Nomor ${item.no}, ${status(answers[item.no])}`}
                  aria-current={item.no === current ? "true" : undefined}
                  onClick={() => onPick(i)}
                  className={`grid aspect-square place-items-center rounded-full border-2 text-sm font-semibold tabular-nums ${style(answers[item.no])} ${
                    item.no === current ? "ring-2 ring-ink ring-offset-2" : ""
                  }`}
                >
                  {item.no}
                </button>
              ),
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function FinishSummary({
  items,
  answers,
  onPick,
}: {
  items: ExamItem[];
  answers: Record<number, Answer>;
  onPick: (index: number) => void;
}) {
  const empty = items.filter((i) => answers[i.no].choice === null);
  const doubt = items.filter((i) => answers[i.no].doubt);
  const jump = (list: ExamItem[], label: string) =>
    list.length > 0 && (
      <button type="button" className="link min-h-11 text-left" onClick={() => onPick(items.indexOf(list[0]))}>
        {label} {list[0].no}
      </button>
    );
  return (
    <div>
      <p>
        {items.length - empty.length} dari {items.length} soal sudah dijawab
        {empty.length > 0 && `, ${empty.length} masih kosong`}
        {doubt.length > 0 && `, ${doubt.length} ditandai ragu-ragu`}. Setelah diakhiri, jawaban tidak bisa
        diubah.
      </p>
      <div className="mt-2 flex flex-wrap gap-x-6">
        {jump(empty, "Buka soal kosong nomor")}
        {jump(doubt, "Buka soal ragu-ragu nomor")}
      </div>
    </div>
  );
}
