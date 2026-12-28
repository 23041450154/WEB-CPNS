"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { ChoiceList, Explanation, QuestionBody, RevealedOptions } from "@/components/question";
import { LoadState, Notice } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { LETTERS } from "@/lib/format";
import type { DrillState } from "@/lib/types";
import { useAction } from "@/lib/use-action";

function verdict({ kind, item }: DrillState) {
  if (kind === "TKP") {
    if (item.points === 5) return "Paling tepat, 5 poin.";
    const best = item.options.findIndex((o) => o.points === 5);
    return `Jawabanmu bernilai ${item.points} poin. Yang paling tepat ${LETTERS[best]}.`;
  }
  return item.choice === item.answer ? "Benar." : `Salah. Kuncinya ${LETTERS[item.answer!]}.`;
}

export default function DrillSessionPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error, mutate } = useApi<DrillState>(`/drills/${id}`, { revalidateOnFocus: false });
  const action = useAction();
  const top = useRef<HTMLDivElement>(null);
  const finished = data?.finished;

  useEffect(() => {
    if (finished) router.replace(`/hasil/${id}`);
  }, [finished, id, router]);

  if (!data || finished) return <LoadState what="soal" error={error} retry={() => mutate()} />;

  const { item } = data;
  const revealed = item.choice !== null;
  const right = data.kind === "TKP" ? item.points === 5 : item.choice === item.answer;

  const answer = (choice: number) =>
    action.run(async () => {
      const next = await api<DrillState>(`/drills/${id}/answer`, { json: { no: item.no, choice } });
      await mutate({ ...next, restarted: data.restarted }, { revalidate: false });
    });

  const next = () =>
    action.run(async () => {
      await mutate(await api<DrillState>(`/drills/${id}/next`, { method: "POST" }), { revalidate: false });
      window.scrollTo({ top: 0 });
      top.current?.focus();
    });

  const finish = () =>
    action.run(async () => {
      const { saved } = await api<{ saved: boolean }>(`/drills/${id}/finish`, { method: "POST" });
      router.replace(saved ? `/hasil/${id}` : "/drilling");
    });

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div>
          <h1 className="text-xl font-bold">{data.title}</h1>
          <p className="text-sm text-muted tabular-nums">
            {data.correct} tepat dari {data.answered} dijawab. {data.seen} dari {data.total} soal bank
            sudah muncul.
          </p>
        </div>
        <button type="button" className="btn btn-plain" disabled={action.busy} onClick={finish}>
          Akhiri drilling
        </button>
      </div>

      {data.restarted && (
        <Notice tone="warning">Semua soal di bank ini sudah pernah muncul. Putaran baru dimulai.</Notice>
      )}

      <div ref={top} tabIndex={-1} className="sheet space-y-5 p-4 outline-none sm:p-6">
        <p className="text-sm text-muted">
          <span className="font-bold text-ink">Soal {item.no}</span>
          {item.topic && ` · ${item.topic}`}
        </p>
        <QuestionBody text={item.text} image={item.image} />
        {revealed ? (
          <>
            <RevealedOptions options={item.options} answer={item.answer} choice={item.choice} />
            <Notice tone={right ? "success" : data.kind === "TKP" ? "warning" : "error"}>
              <strong>{verdict(data)}</strong>
            </Notice>
            <Explanation text={item.explanation ?? ""} />
          </>
        ) : (
          <ChoiceList options={item.options} choice={null} onChoose={answer} disabled={action.busy} />
        )}
      </div>

      {action.error && <Notice tone="error">{action.error}</Notice>}
      {revealed && (
        <div className="sticky bottom-0 -mx-4 border-t border-line bg-page px-4 py-3 sm:static sm:mx-0 sm:border-0 sm:p-0">
          <button
            type="button"
            className="btn btn-primary w-full sm:ml-auto sm:flex sm:w-auto"
            disabled={action.busy}
            onClick={next}
          >
            Soal berikutnya
          </button>
        </div>
      )}
    </div>
  );
}
