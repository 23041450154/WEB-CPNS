"use client";

import { useState } from "react";
import { Dialog, Field, Notice } from "@/components/ui";
import { api, RequestError } from "@/lib/api";
import type { Bank } from "@/lib/types";
import { useAction } from "@/lib/use-action";

type RowError = { row: number; message: string };

export function ImportForm({ bank, onClose, onImported }: { bank: Bank; onClose: () => void; onImported: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [images, setImages] = useState<File[]>([]);
  const [progress, setProgress] = useState("");
  const [rowErrors, setRowErrors] = useState<RowError[]>([]);
  const [result, setResult] = useState<{ added: number; skipped: number } | null>(null);
  const { busy, error, run } = useAction();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    setRowErrors([]);
    setResult(null);
    run(async () => {
      try {
        const urls: Record<string, string> = {};
        for (const [i, image] of images.entries()) {
          setProgress(`Mengunggah gambar ${i + 1} dari ${images.length}…`);
          const form = new FormData();
          form.set("file", image);
          urls[image.name] = (await api<{ url: string }>("/admin/images", { form })).url;
        }
        setProgress("Memeriksa soal…");
        const form = new FormData();
        form.set("file", file);
        form.set("images", JSON.stringify(urls));
        setResult(await api(`/admin/banks/${bank.id}/import`, { form }));
        onImported();
      } catch (e) {
        if (e instanceof RequestError && e.status === 422) {
          setRowErrors((e.details as { errors: RowError[] }).errors);
        }
        throw e;
      }
    });
  }

  const label = bank.kind === "SKB" ? `SKB ${bank.name}` : bank.kind;
  return (
    <Dialog title={`Impor soal ${label}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <p>
          Isi soal di{" "}
          <a className="link" href={`/api/admin/banks/${bank.id}/template`} download>
            template {label}
          </a>
          , lalu unggah di sini. Lembar Petunjuk di dalamnya berisi contoh.
        </p>
        <Field label="File Excel (.xlsx)">
          {(id) => (
            <input id={id} type="file" accept=".xlsx" required className="input" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          )}
        </Field>
        <Field label="Gambar soal (opsional)" hint="Pilih semua gambar yang namanya ditulis di Excel. Maksimal 3 MB per gambar.">
          {(id, hintId) => (
            <input id={id} aria-describedby={hintId} type="file" accept="image/png,image/jpeg,image/gif,image/webp" multiple className="input" onChange={(e) => setImages([...(e.target.files ?? [])])} />
          )}
        </Field>
        {error && (
          <Notice tone="error">
            <p>{error}</p>
            {rowErrors.length > 0 && (
              <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto">
                {rowErrors.map((e) => (
                  <li key={e.row}>
                    <strong>Baris {e.row}:</strong> {e.message}
                  </li>
                ))}
              </ul>
            )}
          </Notice>
        )}
        {result && (
          <Notice tone="success">
            {result.added} soal ditambahkan.
            {result.skipped > 0 && ` ${result.skipped} soal dilewati karena sudah ada di bank ini.`}
          </Notice>
        )}
        <button className="btn btn-primary w-full" disabled={busy || !file}>
          {busy ? progress : "Impor soal"}
        </button>
      </form>
    </Dialog>
  );
}
