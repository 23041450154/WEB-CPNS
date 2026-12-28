"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMe } from "@/components/shell";
import { LoadState, Notice } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import type { Bank, HomeData } from "@/lib/types";
import { useAction } from "@/lib/use-action";

export default function DrillPage() {
  const me = useMe();
  const router = useRouter();
  const { data, error, mutate } = useApi<HomeData>("/home");
  const start = useAction();
  const [opening, setOpening] = useState<number | null>(null);

  if (!data) return <LoadState what="bank soal" error={error} retry={() => mutate()} />;

  function open(bankId: number) {
    setOpening(bankId);
    start.run(async () => {
      const { id } = await api<{ id: string }>("/drills", { json: { bankId } });
      router.push(`/drilling/${id}`);
    });
  }

  const group = (title: string, banks: Bank[], allowed: boolean, empty: string) => (
    <section>
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      {!allowed ? (
        <p className="text-muted">Belum terbuka di tier {me.tierName}. Hubungi admin untuk membukanya.</p>
      ) : banks.length === 0 ? (
        <p className="text-muted">{empty}</p>
      ) : (
        <ul className="sheet divide-y divide-line">
          {banks.map((bank) => (
            <li key={bank.id} className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <h3 className="font-semibold break-words">
                  {bank.kind === "SKB" ? bank.name : bank.kind}
                </h3>
                <p className="text-sm text-muted">
                  {bank.kind !== "SKB" && `${bank.name}, `}
                  {bank.total} soal
                </p>
              </div>
              {bank.total > 0 ? (
                <button
                  type="button"
                  className="btn btn-plain"
                  aria-label={`Mulai drilling ${bank.name}`}
                  disabled={start.busy}
                  onClick={() => open(bank.id)}
                >
                  {start.busy && opening === bank.id ? "Membuka…" : "Mulai"}
                </button>
              ) : (
                <span className="shrink-0 text-sm text-muted">Belum ada soal</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Drilling soal</h1>
        <p className="mt-2 text-muted">
          Tanpa batas waktu. Begitu kamu memilih jawaban, kunci dan pembahasannya langsung terbuka.
          Drilling yang belum diakhiri akan dilanjutkan dari soal terakhir.
        </p>
        <p className="mt-2 text-muted">
          Ingin fokus pada satu sub-bagian, misalnya silogisme?{" "}
          <Link href="/materi" className="link">
            Pilih dari halaman Materi
          </Link>
          .
        </p>
      </div>
      {start.error && <Notice tone="error">{start.error}</Notice>}
      {group("SKD", data.skdBanks, me.features.includes("skd_drill"), "")}
      {group("SKB", data.skbBanks, me.features.includes("skb_drill"), "Belum ada bidang SKB yang dibuka admin.")}
    </div>
  );
}
