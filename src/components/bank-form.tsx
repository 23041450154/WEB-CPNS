"use client";

import { useState } from "react";
import { Dialog, Field, Notice } from "@/components/ui";
import { api } from "@/lib/api";
import type { Bank } from "@/lib/types";
import { useAction } from "@/lib/use-action";

export function BankForm({
  bank,
  onClose,
  onSaved,
}: {
  bank?: Bank;
  onClose: () => void;
  onSaved: (created?: Bank) => void;
}) {
  const [name, setName] = useState(bank?.name ?? "");
  const [description, setDescription] = useState(bank?.description ?? "");
  const { busy, error, run } = useAction();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    run(async () => {
      const json = { name, description };
      if (bank) {
        await api(`/admin/banks/${bank.id}`, { method: "PUT", json });
        onSaved();
      } else {
        onSaved(await api<Bank>("/admin/banks", { json }));
      }
    });
  }

  return (
    <Dialog title={bank ? "Ubah bidang SKB" : "Tambah bidang SKB"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <Notice tone="error">{error}</Notice>}
        <Field label="Nama bidang" hint="Contoh: Pranata Komputer, Guru Kelas, Perawat.">
          {(id, hintId) => (
            <input id={id} aria-describedby={hintId} className="input" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
          )}
        </Field>
        <Field label="Keterangan (opsional)">
          {(id) => (
            <input id={id} className="input" maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} />
          )}
        </Field>
        <button className="btn btn-primary w-full" disabled={busy}>
          Simpan
        </button>
      </form>
    </Dialog>
  );
}
