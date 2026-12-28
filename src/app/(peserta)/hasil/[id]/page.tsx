"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Explanation, QuestionBody, RevealedOptions } from "@/components/question";
import { useMe } from "@/components/shell";
import { LoadState } from "@/components/ui";
import { useApi } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { AttemptSummary, ReviewItem, SectionResult } from "@/lib/types";

const listFormat = new Intl.ListFormat("id-ID");

type Review = { summary: AttemptSummary; items: ReviewItem[] | null };

export default function ResultPage() {
  const { id } = useParams<{ id: string }>();
  const me = useMe();
  const { data, error, mutate } = useApi<Review>(`/attempts/${id}/review`, { revalidateOnFocus: false });
  if (!data) return <LoadState what="hasil" error={error} retry={() => mutate()} />;

  const { summary, items } = data;
  const result = summary.result!;
  const drill = summary.mode === "drill";
  const failed = result.sections.filter((s) => s.passed === false).map((s) => s.code);

  return (
    <div className="space-y-10">
      <section>
        <p className="text-muted">
          {summary.title}, {formatDateTime(summary.finishedAt!)}
        </p>
        {drill ? (
          <h1 className="mt-1 text-3xl font-bold">
            {result.sections[0].correct} dari {result.sections[0].count} jawaban tepat
          </h1>
        ) : (
          <>
            <div className="mt-1 flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
              <h1
                className={`text-4xl font-bold sm:text-5xl ${
                  result.passed === false ? "text-danger" : "text-brand"
                }`}
              >
                {result.passed === null ? `Nilai ${result.total}` : result.passed ? "Lolos" : "Tidak lolos"}
              </h1>
              {result.passed !== null && (
                <p className="text-lg">
                  Nilai total{" "}
                  <strong className="text-2xl tabular-nums">{result.total}</strong> dari {result.max}
                </p>
              )}
            </div>
            <p className="mt-3 max-w-xl">
              {failed.length > 0
                ? `Nilai ${listFormat.format(failed)} masih di bawah passing grade.`
                : result.passed
                  ? "Semua subtest mencapai passing grade."
                  : `Dari nilai maksimal ${result.max}.`}
              {result.endedBy === "time" && " Sesi berakhir karena waktu habis."}
            </p>
            <div className="sheet mt-6 divide-y divide-line px-4 sm:px-6">
              {result.sections.map((s) => (
                <SectionRow key={s.code} section={s} />
              ))}
            </div>
          </>
        )}
        <div className="mt-6">
          <Link href={drill ? "/drilling" : "/beranda"} className="btn btn-primary">
            {drill ? "Drilling lagi" : "Kembali ke tryout"}
          </Link>
        </div>
      </section>

      {items ? (
        <ReviewList items={items} sections={result.sections} />
      ) : (
        <p className="text-muted">
          Pembahasan belum terbuka di tier {me.tierName}. Hubungi admin untuk membukanya.
        </p>
      )}
    </div>
  );
}

function SectionRow({ section: s }: { section: SectionResult }) {
  const percent = (n: number) => `${Math.min(100, Math.max(0, (n / (s.max || 1)) * 100))}%`;
  return (
    <div className="grid gap-x-8 gap-y-3 py-4 sm:grid-cols-[14rem_1fr_7rem] sm:items-center">
      <div className="flex items-start justify-between gap-4 sm:block">
        <div>
          <h2 className="font-bold">{s.code === "SKB" ? s.name : s.code}</h2>
          <p className="text-sm text-muted tabular-nums">
            {s.code === "TKP" ? `${s.correct} jawaban bernilai 5` : `Benar ${s.correct} dari ${s.count}`}
            {s.answered < s.count && `, kosong ${s.count - s.answered}`}
          </p>
        </div>
        <Score section={s} className="sm:hidden" />
      </div>
      <div>
        <div className="relative h-3 rounded-sm bg-line">
          <div
            className={`h-full rounded-sm ${s.passed === false ? "bg-danger" : "bg-brand"}`}
            style={{ width: percent(s.score) }}
          />
          {s.passing !== null && (
            <div className="absolute -inset-y-1 w-0.5 bg-ink" style={{ left: percent(s.passing) }} />
          )}
        </div>
        {s.passing !== null && (
          <p className="mt-2 text-sm text-muted tabular-nums">
            Passing grade {s.passing} (garis hitam), maksimal {s.max}
          </p>
        )}
      </div>
      <Score section={s} className="max-sm:hidden" />
    </div>
  );
}

function Score({ section: s, className }: { section: SectionResult; className: string }) {
  return (
    <div className={`text-right ${className}`}>
      <span className="block text-2xl font-bold tabular-nums">{s.score}</span>
      {s.passed !== null && (
        <span className={`text-sm font-semibold ${s.passed ? "text-brand" : "text-danger"}`}>
          {s.passed ? "Mencapai PG" : "Di bawah PG"}
        </span>
      )}
    </div>
  );
}

const isRight = (i: ReviewItem) =>
  i.choice !== null && (i.answer === null ? i.options[i.choice].points === 5 : i.choice === i.answer);

const FILTERS: Record<string, { label: string; test: (item: ReviewItem) => boolean }> = {
  all: { label: "Semua", test: () => true },
  wrong: { label: "Belum tepat", test: (i) => i.choice !== null && !isRight(i) },
  empty: { label: "Kosong", test: (i) => i.choice === null },
  doubt: { label: "Ragu-ragu", test: (i) => i.doubt },
};

function ReviewList({ items, sections }: { items: ReviewItem[]; sections: SectionResult[] }) {
  const [section, setSection] = useState(sections[0].code);
  const [filter, setFilter] = useState("all");
  const own = items.filter((i) => i.section === section);
  const shown = own.filter(FILTERS[filter].test);

  const chip = (active: boolean) =>
    `min-h-11 rounded-control border px-3 text-sm font-semibold ${
      active ? "border-brand bg-brand text-white" : "border-field bg-sheet hover:border-ink"
    }`;

  return (
    <section>
      <h2 className="mb-4 text-xl font-bold">Pembahasan</h2>
      <div className="mb-5 flex flex-wrap gap-x-8 gap-y-3">
        {sections.length > 1 && (
          <div role="group" aria-label="Pilih subtest" className="flex gap-2">
            {sections.map((s) => (
              <button
                key={s.code}
                type="button"
                aria-pressed={s.code === section}
                className={chip(s.code === section)}
                onClick={() => setSection(s.code)}
              >
                {s.code}
              </button>
            ))}
          </div>
        )}
        <div role="group" aria-label="Saring soal" className="flex flex-wrap gap-2">
          {Object.entries(FILTERS).map(([key, { label, test }]) => (
            <button
              key={key}
              type="button"
              aria-pressed={key === filter}
              className={chip(key === filter)}
              onClick={() => setFilter(key)}
            >
              {label} {own.filter(test).length}
            </button>
          ))}
        </div>
      </div>
      {shown.length === 0 && <p className="text-muted">Tidak ada soal di kelompok ini.</p>}
      <ol className="max-w-3xl space-y-4">
        {shown.map((item) => (
          <li key={item.no} className="sheet space-y-4 p-4 sm:p-6">
            <p className="flex flex-wrap justify-between gap-2 text-sm text-muted">
              <span>
                <strong className="text-ink">Nomor {item.no}</strong>
                {item.topic && ` · ${item.topic}`}
              </span>
              <span className="font-semibold text-ink">
                {item.choice === null ? "Tidak dijawab" : `${item.points} poin`}
              </span>
            </p>
            <QuestionBody text={item.text} image={item.image} />
            <RevealedOptions options={item.options} answer={item.answer} choice={item.choice} />
            <Explanation text={item.explanation} />
          </li>
        ))}
      </ol>
    </section>
  );
}
