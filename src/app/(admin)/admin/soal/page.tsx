"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BankForm } from "@/components/bank-form";
import { LoadState } from "@/components/ui";
import { useApi } from "@/lib/api";
import type { Bank, ExamSettings } from "@/lib/types";

export default function BanksPage() {
  const router = useRouter();
  const banks = useApi<Bank[]>("/admin/banks");
  const settings = useApi<{ exam: ExamSettings }>("/admin/settings");
  const [creating, setCreating] = useState(false);

  if (!banks.data || !settings.data) {
    return (
      <LoadState
        what="bank soal"
        error={banks.error ?? settings.error}
        retry={() => {
          banks.mutate();
          settings.mutate();
        }}
      />
    );
  }

  const { skd, skb } = settings.data.exam;
  const need = { TWK: skd.twk.count, TIU: skd.tiu.count, TKP: skd.tkp.count, SKB: skb.minCount };
  const list = (rows: Bank[]) => (
    <ul className="sheet divide-y divide-line">
      {rows.map((bank) => {
        const short = need[bank.kind] - bank.total;
        return (
          <li key={bank.id}>
            <Link href={`/admin/soal/${bank.id}`} className="flex items-center justify-between gap-4 px-4 py-4 hover:bg-page sm:px-5">
              <div className="min-w-0">
                <h3 className="font-bold break-words">{bank.kind === "SKB" ? bank.name : bank.kind}</h3>
                <p className="text-sm text-muted">{bank.kind === "SKB" ? bank.description : bank.name}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-bold tabular-nums">{bank.total} soal</p>
                <p className={`text-sm ${short > 0 ? "text-danger" : "text-muted"}`}>
                  {short > 0 ? `Kurang ${short} untuk tryout` : "Cukup untuk tryout"}
                </p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
  const skbBanks = banks.data.filter((b) => b.kind === "SKB");

  return (
    <div className="max-w-4xl space-y-10">
      <section>
        <h1 className="mb-4 text-2xl font-bold">Bank soal SKD</h1>
        {list(banks.data.filter((b) => b.kind !== "SKB"))}
      </section>
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold">Bank soal SKB</h2>
          <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
            Tambah bidang
          </button>
        </div>
        {skbBanks.length ? (
          list(skbBanks)
        ) : (
          <p className="text-muted">Belum ada bidang SKB. Tambahkan bidang dulu, lalu impor soalnya.</p>
        )}
      </section>
      {creating && (
        <BankForm onClose={() => setCreating(false)} onSaved={(bank) => router.push(`/admin/soal/${bank!.id}`)} />
      )}
    </div>
  );
}
