"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AttemptList } from "@/components/attempt-list";
import { useMe } from "@/components/shell";
import { Confirm, LoadState } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import type { ExamKind, HomeData } from "@/lib/types";
import { useAction } from "@/lib/use-action";

type Pending = { kind: ExamKind; bankId: number | null; title: string; minutes: number; count: number };

export default function HomePage() {
  const me = useMe();
  const router = useRouter();
  const { data, error, mutate } = useApi<HomeData>("/home");
  const [pending, setPending] = useState<Pending | null>(null);
  const start = useAction();

  if (!data) return <LoadState what="daftar tryout" error={error} retry={() => mutate()} />;

  const { skd, skb } = data.settings;
  const sections = [
    { code: "TWK", name: "Wawasan kebangsaan", ...skd.twk },
    { code: "TIU", name: "Intelegensia umum", ...skd.tiu },
    { code: "TKP", name: "Karakteristik pribadi", ...skd.tkp },
  ];
  const skdCount = sections.reduce((sum, s) => sum + s.count, 0);
  const canSkd = me.features.includes("skd_tryout");
  const canSkb = me.features.includes("skb_tryout");

  const open = (next: Pending) => {
    start.setError(null);
    setPending(next);
  };

  return (
    <div className="space-y-10">
      {data.active && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-sheet bg-doubt-soft p-5">
          <div>
            <h2 className="font-bold">{data.active.title} masih berjalan</h2>
            <p className="mt-1 text-muted">Waktunya terus dihitung. Jawabanmu sudah tersimpan.</p>
          </div>
          <Link href={`/tryout/${data.active.id}`} className="btn btn-primary">
            Lanjutkan
          </Link>
        </section>
      )}

      <section className="sheet p-5 sm:p-8">
        <div className="grid gap-8 md:grid-cols-[1fr_1.1fr] md:items-center">
          <div>
            <h1 className="text-3xl font-bold">Tryout SKD</h1>
            <p className="mt-2 text-lg">
              {skdCount} soal dalam {skd.durationMinutes} menit
            </p>
            <p className="mt-2 max-w-sm text-muted">
              Kamu lolos kalau ketiga subtest mencapai passing grade.
            </p>
            <div className="mt-6">
              {!canSkd ? (
                <Locked />
              ) : !data.skd.ready ? (
                <p className="text-muted">
                  Bank soal {data.skd.missing.join(", ")} belum cukup. Tunggu admin melengkapinya.
                </p>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary w-full sm:w-auto"
                  disabled={Boolean(data.active)}
                  onClick={() =>
                    open({
                      kind: "SKD",
                      bankId: null,
                      title: "Tryout SKD",
                      minutes: skd.durationMinutes,
                      count: skdCount,
                    })
                  }
                >
                  Mulai tryout SKD
                </button>
              )}
            </div>
          </div>
          <table className="w-full text-left tabular-nums">
            <thead className="text-sm text-muted">
              <tr className="border-b border-line">
                <th className="py-2 font-normal">Subtest</th>
                <th className="py-2 text-right font-normal">Soal</th>
                <th className="py-2 pl-4 text-right font-normal">Passing grade</th>
              </tr>
            </thead>
            <tbody>
              {sections.map((s) => (
                <tr key={s.code} className="border-b border-line last:border-0">
                  <th scope="row" className="py-3 font-bold">
                    {s.code}
                    <span className="block text-sm font-normal text-muted">{s.name}</span>
                  </th>
                  <td className="py-3 text-right">{s.count}</td>
                  <td className="py-3 text-right text-lg font-bold">{s.passing}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold">Tryout SKB</h2>
        <p className="mt-1 text-muted">
          {skb.minCount === skb.maxCount ? skb.maxCount : `${skb.minCount} sampai ${skb.maxCount}`} soal
          dalam {skb.durationMinutes} menit, sesuai bidang yang kamu lamar.
        </p>
        <div className="mt-4">
          {!canSkb ? (
            <Locked />
          ) : data.skbBanks.length === 0 ? (
            <p className="text-muted">Belum ada bidang SKB yang dibuka admin.</p>
          ) : (
            <ul className="sheet divide-y divide-line">
              {data.skbBanks.map((bank) => (
                <li key={bank.id} className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
                  <div className="min-w-0">
                    <h3 className="font-semibold break-words">{bank.name}</h3>
                    {bank.description && <p className="text-sm text-muted">{bank.description}</p>}
                  </div>
                  {bank.ready ? (
                    <button
                      type="button"
                      className="btn btn-plain"
                      aria-label={`Mulai tryout SKB ${bank.name}`}
                      disabled={Boolean(data.active)}
                      onClick={() =>
                        open({
                          kind: "SKB",
                          bankId: bank.id,
                          title: `Tryout SKB ${bank.name}`,
                          minutes: skb.durationMinutes,
                          count: Math.min(bank.total, skb.maxCount),
                        })
                      }
                    >
                      Mulai
                    </button>
                  ) : (
                    <span className="shrink-0 text-sm text-muted">Soal belum cukup</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {data.recent.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-bold">Hasil terakhir</h2>
          <AttemptList attempts={data.recent} />
        </section>
      )}

      {pending && (
        <Confirm
          title={pending.title}
          confirmLabel={start.busy ? "Menyiapkan soal…" : "Mulai sekarang"}
          busy={start.busy}
          error={start.error}
          onClose={() => setPending(null)}
          onConfirm={() =>
            start.run(async () => {
              const { id } = await api<{ id: string }>("/tryouts", {
                json: { kind: pending.kind, bankId: pending.bankId },
              });
              router.push(`/tryout/${id}`);
            })
          }
        >
          <p>
            {pending.count} soal, {pending.minutes} menit. Waktu langsung berjalan setelah kamu mulai
            dan tidak bisa dijeda, walau halaman ditutup.
          </p>
        </Confirm>
      )}
    </div>
  );
}

function Locked() {
  const me = useMe();
  return <p className="text-muted">Belum terbuka di tier {me.tierName}. Hubungi admin untuk membukanya.</p>;
}
