"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ExamRunner } from "@/components/exam-runner";
import { LoadState } from "@/components/ui";
import { api } from "@/lib/api";
import type { AttemptSummary, RunningExam } from "@/lib/types";

export default function TryoutPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [exam, setExam] = useState<RunningExam | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [tries, setTries] = useState(0);

  // Tanpa cache SWR: sisa waktu dan jawaban harus selalu yang terbaru dari server.
  useEffect(() => {
    let stale = false;
    api<RunningExam | AttemptSummary>(`/tryouts/${id}`)
      .then((data) => {
        if (stale) return;
        if ("items" in data) setExam(data);
        else router.replace(`/hasil/${id}`);
      })
      .catch((e) => !stale && setError(e));
    return () => {
      stale = true;
    };
  }, [id, router, tries]);

  if (!exam) {
    return (
      <LoadState
        what="soal"
        error={error}
        retry={() => {
          setError(null);
          setTries(tries + 1);
        }}
      />
    );
  }
  return <ExamRunner key={exam.id} exam={exam} />;
}
