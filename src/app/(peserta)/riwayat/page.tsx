"use client";

import Link from "next/link";
import { AttemptList } from "@/components/attempt-list";
import { LoadState } from "@/components/ui";
import { useApi } from "@/lib/api";
import type { AttemptSummary } from "@/lib/types";

export default function HistoryPage() {
  const { data, error, mutate } = useApi<AttemptSummary[]>("/attempts");
  if (!data) return <LoadState what="riwayat" error={error} retry={() => mutate()} />;
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Riwayat</h1>
      {data.length ? (
        <AttemptList attempts={data} />
      ) : (
        <p>
          Belum ada sesi yang dikerjakan. <Link className="link" href="/beranda">Mulai tryout pertamamu</Link>.
        </p>
      )}
    </>
  );
}
