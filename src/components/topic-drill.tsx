"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useVisitor } from "@/components/shell";
import { Notice } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import type { BankKind, TopicCount } from "@/lib/types";
import { useAction } from "@/lib/use-action";

export function TopicDrill({ kind, topic }: { kind: BankKind; topic: string }) {
  const me = useVisitor();
  const router = useRouter();
  const { data, error, mutate } = useApi<TopicCount[]>(me ? "/materi" : null);
  const start = useAction();

  if (!me) {
    return (
      <div className="space-y-3">
        <p className="text-muted">Latihan soal sub-bagian ini memerlukan akun. Akun dibuat oleh admin.</p>
        <Link href="/masuk" className="btn btn-primary w-full sm:w-auto">
          Masuk untuk berlatih
        </Link>
      </div>
    );
  }
  if (!me.features.includes("skd_drill")) {
    return <p className="text-muted">Latihan belum terbuka di tier {me.tierName}. Hubungi admin untuk membukanya.</p>;
  }
  if (error && !data) {
    return (
      <div className="flex flex-wrap items-center gap-4">
        <p role="alert">Jumlah soal gagal dimuat.</p>
        <button type="button" className="btn btn-plain" onClick={() => mutate()}>
          Muat ulang
        </button>
      </div>
    );
  }
  if (!data) return <p role="status" className="text-muted">Memuat soal latihan…</p>;

  const found = data.find((t) => t.kind === kind && t.topic === topic);
  if (!found) return <p className="text-muted">Belum ada soal latihan untuk sub-bagian ini.</p>;

  return (
    <div className="space-y-3">
      <button
        type="button"
        className="btn btn-primary w-full sm:w-auto"
        disabled={start.busy}
        onClick={() =>
          start.run(async () => {
            const { id } = await api<{ id: string }>("/drills", { json: { bankId: found.bankId, topic } });
            router.push(`/drilling/${id}`);
          })
        }
      >
        {start.busy ? "Membuka…" : `Latihan ${found.total} soal`}
      </button>
      {start.error && <Notice tone="error">{start.error}</Notice>}
    </div>
  );
}
