"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useDeferredValue, useState } from "react";
import { BankForm } from "@/components/bank-form";
import { ImportForm } from "@/components/import-form";
import { Explanation, QuestionBody, RevealedOptions } from "@/components/question";
import { QuestionForm } from "@/components/question-form";
import { Confirm, LoadState } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import type { Bank, Question } from "@/lib/types";
import { useAction } from "@/lib/use-action";

type Page = { items: Question[]; total: number; pageSize: number };
type Panel =
  | { type: "import" | "create" | "rename" | "deleteBank" }
  | { type: "edit" | "deleteQuestion"; question: Question }
  | null;

export default function BankPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [panel, setPanel] = useState<Panel>(null);
  const query = useDeferredValue(search);
  const bank = useApi<Bank>(`/admin/banks/${id}`);
  const list = useApi<Page>(
    `/admin/banks/${id}/questions?page=${page}&q=${encodeURIComponent(query)}`,
    { keepPreviousData: true },
  );
  const remove = useAction();

  if (!bank.data) return <LoadState what="bank soal" error={bank.error} retry={() => bank.mutate()} />;

  const { kind, name, total } = bank.data;
  const pages = list.data ? Math.max(1, Math.ceil(list.data.total / list.data.pageSize)) : 1;
  const close = () => {
    setPanel(null);
    remove.setError(null);
  };
  const refresh = () => {
    bank.mutate();
    list.mutate();
  };

  return (
    <div className="max-w-4xl">
      <Link href="/admin/soal" className="link inline-flex min-h-11 items-center text-sm">
        Semua bank soal
      </Link>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold break-words">{kind === "SKB" ? `SKB ${name}` : `${kind}, ${name}`}</h1>
          <p className="mt-1 text-muted">{total} soal</p>
          {kind === "SKB" && (
            <div className="flex gap-5 text-sm">
              <button type="button" className="link min-h-11" onClick={() => setPanel({ type: "rename" })}>
                Ubah nama
              </button>
              <button type="button" className="min-h-11 font-semibold text-danger" onClick={() => setPanel({ type: "deleteBank" })}>
                Hapus bidang
              </button>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <a className="btn btn-plain" href={`/api/admin/banks/${id}/template`} download>
            Unduh template
          </a>
          <button type="button" className="btn btn-plain" onClick={() => setPanel({ type: "create" })}>
            Tambah satu soal
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setPanel({ type: "import" })}>
            Impor Excel
          </button>
        </div>
      </div>

      {total > 0 && (
        <input
          type="search"
          aria-label="Cari soal"
          placeholder="Cari isi soal atau materi"
          className="input mb-4"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      )}

      {!list.data ? (
        <LoadState what="soal" error={list.error} retry={() => list.mutate()} />
      ) : list.data.items.length === 0 ? (
        <p className="py-10 text-center text-muted">
          {query ? `Tidak ada soal yang cocok dengan "${query}".` : "Bank ini masih kosong. Unduh template, isi soalnya, lalu impor."}
        </p>
      ) : (
        <ul className="sheet divide-y divide-line">
          {list.data.items.map((q) => (
            <li key={q.id}>
              <details className="group">
                <summary className="flex min-h-14 items-center gap-4 px-4 py-3 hover:bg-page sm:px-5">
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 break-words group-open:font-semibold">{q.text || "Soal bergambar"}</span>
                    {q.topic && <span className="text-sm text-muted">{q.topic}</span>}
                  </span>
                  <span className="shrink-0 text-sm font-semibold text-brand">
                    <span className="group-open:hidden">Buka</span>
                    <span className="hidden group-open:inline">Tutup</span>
                  </span>
                </summary>
                <div className="space-y-5 border-t border-line px-4 py-5 sm:px-5">
                  <QuestionBody text={q.text} image={q.image} />
                  <RevealedOptions options={q.options} answer={q.answer} choice={null} />
                  <Explanation text={q.explanation} />
                  <div className="flex gap-3">
                    <button type="button" className="btn btn-plain" onClick={() => setPanel({ type: "edit", question: q })}>
                      Ubah
                    </button>
                    <button type="button" className="btn text-danger hover:bg-danger-soft" onClick={() => setPanel({ type: "deleteQuestion", question: q })}>
                      Hapus
                    </button>
                  </div>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Halaman soal" className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <button type="button" className="btn btn-plain" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Sebelumnya
          </button>
          <span className="text-sm tabular-nums">
            Halaman {page} dari {pages}
          </span>
          <button type="button" className="btn btn-plain" disabled={page >= pages} onClick={() => setPage(page + 1)}>
            Berikutnya
          </button>
        </nav>
      )}

      {panel?.type === "import" && <ImportForm bank={bank.data} onClose={close} onImported={refresh} />}
      {(panel?.type === "create" || panel?.type === "edit") && (
        <QuestionForm
          bank={bank.data}
          question={panel.type === "edit" ? panel.question : undefined}
          onClose={close}
          onSaved={() => {
            close();
            refresh();
          }}
        />
      )}
      {panel?.type === "rename" && (
        <BankForm
          bank={bank.data}
          onClose={close}
          onSaved={() => {
            close();
            refresh();
          }}
        />
      )}
      {panel?.type === "deleteQuestion" && (
        <Confirm
          danger
          title="Hapus soal ini?"
          confirmLabel="Hapus soal"
          busy={remove.busy}
          error={remove.error}
          onClose={close}
          onConfirm={() =>
            remove.run(async () => {
              await api(`/admin/questions/${panel.question.id}`, { method: "DELETE" });
              close();
              refresh();
            })
          }
        >
          <p>Soal tidak akan muncul lagi di tryout dan drilling. Riwayat peserta yang sudah mengerjakannya tetap ada.</p>
        </Confirm>
      )}
      {panel?.type === "deleteBank" && (
        <Confirm
          danger
          title={`Hapus bidang ${name}?`}
          confirmLabel="Hapus bidang"
          busy={remove.busy}
          error={remove.error}
          onClose={close}
          onConfirm={() =>
            remove.run(async () => {
              await api(`/admin/banks/${id}`, { method: "DELETE" });
              router.replace("/admin/soal");
            })
          }
        >
          <p>Bidang ini beserta {total} soalnya tidak bisa dipakai lagi. Riwayat peserta tetap ada.</p>
        </Confirm>
      )}
    </div>
  );
}
