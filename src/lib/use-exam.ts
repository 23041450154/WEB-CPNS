import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, RequestError } from "./api";
import type { RunningExam } from "./types";

export type Answer = { choice: number | null; doubt: boolean };
type Answers = Record<number, Answer>;
export type SyncState = "saved" | "saving" | "offline" | "loggedOut";

const RETRY_MS = 3000;

function readPending(key: string): Answers {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "{}");
  } catch {
    return {};
  }
}

function writePending(key: string, pending: Answers) {
  try {
    if (Object.keys(pending).length) localStorage.setItem(key, JSON.stringify(pending));
    else localStorage.removeItem(key);
  } catch {
    // Penyimpanan browser penuh atau diblokir. Jawaban tetap dikirim ke server.
  }
}

const toPatch = (answers: Answers) =>
  Object.entries(answers).map(([no, answer]) => ({ no: Number(no), ...answer }));

/** Menyimpan jawaban dan sisa waktu. Jawaban yang belum terkirim dicadangkan di perangkat. */
export function useExam(exam: RunningExam) {
  const router = useRouter();
  const storageKey = `tryout:${exam.id}`;
  const [answers, setAnswers] = useState<Answers>(() => ({
    ...Object.fromEntries(exam.items.map(({ no, choice, doubt }) => [no, { choice, doubt }])),
    ...readPending(storageKey),
  }));
  const [remainingMs, setRemainingMs] = useState(exam.remainingMs);
  const [sync, setSync] = useState<SyncState>("saved");
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);

  const pending = useRef<Answers>({});
  const deadline = useRef(0);
  const flushing = useRef(false);
  const done = useRef(false);

  const timeUp = remainingMs <= 0;

  const flush = useCallback(
    async (resync = false) => {
      const batch = { ...pending.current };
      if (flushing.current || done.current || (!resync && !Object.keys(batch).length)) return;
      flushing.current = true;
      setSync("saving");
      try {
        const { remainingMs: left } = await api<{ remainingMs: number }>(`/tryouts/${exam.id}`, {
          method: "PATCH",
          json: { answers: toPatch(batch) },
        });
        deadline.current = Date.now() + left;
        for (const [no, answer] of Object.entries(batch)) {
          if (pending.current[Number(no)] === answer) delete pending.current[Number(no)];
        }
        writePending(storageKey, pending.current);
        setSync(Object.keys(pending.current).length ? "saving" : "saved");
      } catch (error) {
        const status = error instanceof RequestError ? error.status : 0;
        if (status === 409 && !done.current) {
          // Sesi sudah ditutup, misalnya dari tab lain.
          done.current = true;
          writePending(storageKey, {});
          router.replace(`/hasil/${exam.id}`);
        } else {
          setSync(status === 401 ? "loggedOut" : "offline");
        }
      } finally {
        flushing.current = false;
      }
    },
    [exam.id, router, storageKey],
  );

  const finish = useCallback(async () => {
    if (done.current) return;
    done.current = true;
    setFinishing(true);
    setFinishError(null);
    try {
      await api(`/tryouts/${exam.id}/finish`, { json: { answers: toPatch(pending.current) } });
      writePending(storageKey, {});
      router.replace(`/hasil/${exam.id}`);
    } catch (error) {
      done.current = false;
      setFinishing(false);
      setFinishError((error as Error).message);
    }
  }, [exam.id, router, storageKey]);

  useEffect(() => {
    deadline.current = Date.now() + exam.remainingMs;
    pending.current = readPending(storageKey);

    const tick = setInterval(() => setRemainingMs(deadline.current - Date.now()), 250);
    const retry = setInterval(() => flush(), RETRY_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") flush(true);
    };
    const onOnline = () => flush(true);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    return () => {
      clearInterval(tick);
      clearInterval(retry);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
    };
  }, [exam.remainingMs, flush, storageKey]);

  useEffect(() => {
    if (!timeUp) return;
    const first = setTimeout(finish);
    const retry = setInterval(finish, RETRY_MS);
    return () => {
      clearTimeout(first);
      clearInterval(retry);
    };
  }, [timeUp, finish]);

  const update = useCallback(
    (no: number, change: Partial<Answer>) => {
      if (done.current) return;
      const next = { ...answers[no], ...change };
      setAnswers({ ...answers, [no]: next });
      pending.current[no] = next;
      writePending(storageKey, pending.current);
      flush();
    },
    [answers, flush, storageKey],
  );

  return { answers, update, remainingMs, timeUp, sync, finish, finishing, finishError };
}
