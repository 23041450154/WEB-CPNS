"use client";

import Link from "next/link";
import { useVisitor } from "@/components/shell";
import { useApi } from "@/lib/api";
import { KIND_NAMES, MATERI } from "@/lib/materi";
import type { TopicCount } from "@/lib/types";

export default function MateriPage() {
  // Materi tetap bisa dibaca walau jumlah soal gagal dimuat.
  const { data } = useApi<TopicCount[]>(useVisitor() ? "/materi" : null);

  return (
    <div className="max-w-3xl space-y-10">
      <div>
        <h1 className="text-2xl font-bold">Materi SKD</h1>
        <p className="mt-2 text-muted">
          {MATERI.length} sub-bagian mengikuti kisi-kisi SKD 2026. Baca ringkasannya, lalu langsung berlatih
          di sub-bagian yang sama.
        </p>
      </div>
      {(["TWK", "TIU", "TKP"] as const).map((kind) => (
        <section key={kind} aria-labelledby={`materi-${kind}`}>
          <h2 id={`materi-${kind}`} className="mb-3 text-lg font-bold">
            {kind} <span className="font-normal text-muted">{KIND_NAMES[kind]}</span>
          </h2>
          <ul className="sheet divide-y divide-line">
            {MATERI.filter((m) => m.kind === kind).map((m) => {
              const total = data?.find((t) => t.kind === kind && t.topic === m.topic)?.total;
              return (
                <li key={m.slug} className="px-4 py-3 sm:px-5">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="min-w-0">
                      <Link href={`/materi/${m.slug}`} className="link inline-flex min-h-11 items-center">
                        {m.topic}
                      </Link>
                    </h3>
                    {total !== undefined && (
                      <span className="shrink-0 text-sm text-muted tabular-nums">{total} soal</span>
                    )}
                  </div>
                  <p className="text-sm text-muted">
                    {m.kelompok && `${m.kelompok}. `}
                    {m.ringkas}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
