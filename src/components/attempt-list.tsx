import Link from "next/link";
import { formatDateTime } from "@/lib/format";
import type { AttemptSummary } from "@/lib/types";

export function Verdict({ passed }: { passed: boolean | null }) {
  if (passed === null) return null;
  return (
    <span
      className={`rounded-sm px-2 py-0.5 text-sm font-bold whitespace-nowrap ${
        passed ? "bg-brand-soft text-brand-deep" : "bg-danger-soft text-danger"
      }`}
    >
      {passed ? "Lolos" : "Tidak lolos"}
    </span>
  );
}

function target({ id, mode, finishedAt }: AttemptSummary) {
  if (finishedAt) return `/hasil/${id}`;
  return mode === "tryout" ? `/tryout/${id}` : `/drilling/${id}`;
}

export function AttemptList({ attempts }: { attempts: AttemptSummary[] }) {
  return (
    <ul className="sheet divide-y divide-line">
      {attempts.map((a) => (
        <li key={a.id}>
          <Link
            href={target(a)}
            className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-page sm:px-5"
          >
            <div className="min-w-0">
              <p className="font-semibold break-words">{a.title}</p>
              <p className="text-sm text-muted">{formatDateTime(a.startedAt)}</p>
              {a.mode === "tryout" && a.kind === "SKD" && a.result && (
                <p className="mt-1 text-sm tabular-nums">
                  {a.result.sections.map((s) => `${s.code} ${s.score}`).join(", ")}
                </p>
              )}
            </div>
            <div className="shrink-0 text-right">
              {!a.result ? (
                <span className="font-semibold text-brand">Lanjutkan</span>
              ) : a.mode === "drill" ? (
                <span className="tabular-nums">
                  {a.result.sections[0].correct} dari {a.result.sections[0].count} tepat
                </span>
              ) : (
                <>
                  <span className="block text-xl font-bold tabular-nums">{a.result.total}</span>
                  <Verdict passed={a.result.passed} />
                </>
              )}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
