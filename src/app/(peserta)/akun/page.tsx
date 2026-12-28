"use client";

import { useState } from "react";
import { useMe } from "@/components/shell";
import { Field, Notice } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { FEATURE_KEYS, FEATURES } from "@/lib/types";
import { useAction } from "@/lib/use-action";

export default function AccountPage() {
  const me = useMe();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    run(async () => {
      await api("/auth/password", { json: { current, next } });
      setCurrent("");
      setNext("");
      setSaved(true);
    });
  }

  const facts = [
    ["Email", me.email],
    ["Tier", me.role === "admin" ? "Admin" : me.tierName],
    ["Aktif sampai", me.expiresOn ? formatDate(me.expiresOn) : "Tanpa batas"],
    ["Fitur terbuka", FEATURE_KEYS.filter((f) => me.features.includes(f)).map((f) => FEATURES[f]).join(", ") || "Belum ada"],
  ];

  return (
    <div className="grid gap-10 md:grid-cols-2 md:gap-16">
      <section>
        <h1 className="mb-6 text-2xl font-bold break-words">{me.name}</h1>
        <dl className="space-y-4">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <form onSubmit={submit} className="sheet space-y-4 p-5 sm:p-6">
        <h2 className="text-lg font-bold">Ganti kata sandi</h2>
        {saved && <Notice tone="success">Kata sandi sudah diganti. Perangkat lain otomatis keluar.</Notice>}
        {error && <Notice tone="error">{error}</Notice>}
        <Field label="Kata sandi lama">
          {(id) => (
            <input id={id} className="input" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
          )}
        </Field>
        <Field label="Kata sandi baru" hint="Minimal 8 karakter.">
          {(id, hintId) => (
            <input id={id} aria-describedby={hintId} className="input" type="password" autoComplete="new-password" minLength={8} required value={next} onChange={(e) => setNext(e.target.value)} />
          )}
        </Field>
        <button className="btn btn-primary" disabled={busy}>
          Simpan kata sandi
        </button>
      </form>
    </div>
  );
}
