"use client";

import { useState } from "react";
import { Check, Field, LoadState, Notice, NumberField } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { FEATURE_KEYS, FEATURES, type ExamSettings, type Tier } from "@/lib/types";
import { useAction } from "@/lib/use-action";

type Settings = { exam: ExamSettings; tiers: Tier[] };

export default function SettingsPage() {
  const { data, error, mutate } = useApi<Settings>("/admin/settings", { revalidateOnFocus: false });
  if (!data) return <LoadState what="pengaturan" error={error} retry={() => mutate()} />;
  return (
    <div className="max-w-4xl space-y-10">
      <div>
        <h1 className="text-2xl font-bold">Pengaturan</h1>
        <p className="mt-1 text-muted">
          Perubahan berlaku untuk sesi baru. Tryout yang sedang berjalan tetap memakai aturan lama.
        </p>
      </div>
      <ExamForm initial={data.exam} onSaved={(exam) => mutate({ ...data, exam }, { revalidate: false })} />
      <TierForm initial={data.tiers} onSaved={(tiers) => mutate({ ...data, tiers }, { revalidate: false })} />
    </div>
  );
}

function SaveBar({ busy, error, saved, label }: { busy: boolean; error: string | null; saved: boolean; label: string }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <button className="btn btn-primary" disabled={busy}>
        {label}
      </button>
      {error && <Notice tone="error">{error}</Notice>}
      {saved && !error && !busy && (
        <p role="status" className="font-semibold text-brand">
          Tersimpan.
        </p>
      )}
    </div>
  );
}

function ExamForm({ initial, onSaved }: { initial: ExamSettings; onSaved: (exam: ExamSettings) => void }) {
  const [exam, setExam] = useState(initial);
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();

  // Kolom yang sedang dikosongkan bernilai null sementara. Browser menahan submit sampai terisi lagi.
  const num = (value: number | null) => value as number;
  const change = (next: ExamSettings) => {
    setSaved(false);
    setExam(next);
  };
  const setSkd = (part: Partial<ExamSettings["skd"]>) => change({ ...exam, skd: { ...exam.skd, ...part } });
  const setSkb = (part: Partial<ExamSettings["skb"]>) => change({ ...exam, skb: { ...exam.skb, ...part } });
  const { skd, skb } = exam;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    run(async () => {
      await api("/admin/settings", { method: "PUT", json: { exam } });
      onSaved(exam);
      setSaved(true);
    });
  }

  const row = "grid grid-cols-2 gap-4 sm:grid-cols-[5rem_repeat(4,1fr)] sm:items-end";
  const rowTitle = "col-span-2 font-bold sm:col-span-1 sm:pb-3";

  return (
    <form onSubmit={submit} className="space-y-6">
      <section className="sheet space-y-6 p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Tryout SKD</h2>
            <p className="text-muted">Total {skd.twk.count + skd.tiu.count + skd.tkp.count} soal</p>
          </div>
          <div className="w-40">
            <NumberField label="Durasi (menit)" min={1} max={600} value={skd.durationMinutes} onChange={(v) => setSkd({ durationMinutes: num(v) })} />
          </div>
        </div>
        {(["twk", "tiu"] as const).map((key) => {
          const set = (part: Partial<(typeof skd)["twk"]>) => setSkd({ [key]: { ...skd[key], ...part } });
          return (
            <div key={key} className={row}>
              <h3 className={rowTitle}>{key.toUpperCase()}</h3>
              <NumberField label="Jumlah soal" min={1} max={300} value={skd[key].count} onChange={(v) => set({ count: num(v) })} />
              <NumberField label="Passing grade" min={0} value={skd[key].passing} onChange={(v) => set({ passing: num(v) })} />
              <NumberField label="Poin benar" min={1} value={skd[key].correct} onChange={(v) => set({ correct: num(v) })} />
              <NumberField label="Poin salah" max={0} value={skd[key].wrong} onChange={(v) => set({ wrong: num(v) })} />
            </div>
          );
        })}
        <div className={row}>
          <h3 className={rowTitle}>TKP</h3>
          <NumberField label="Jumlah soal" min={1} max={300} value={skd.tkp.count} onChange={(v) => setSkd({ tkp: { ...skd.tkp, count: num(v) } })} />
          <NumberField label="Passing grade" min={0} value={skd.tkp.passing} onChange={(v) => setSkd({ tkp: { ...skd.tkp, passing: num(v) } })} />
          <p className="col-span-2 text-sm text-muted sm:pb-3">Poin 1 sampai 5 mengikuti tiap opsi soal.</p>
        </div>
      </section>

      <section className="sheet space-y-6 p-4 sm:p-6">
        <div>
          <h2 className="text-xl font-bold">Tryout SKB</h2>
          <p className="text-muted">
            Tryout memakai soal sebanyak isi bank, asal berada di antara jumlah minimal dan maksimal.
          </p>
        </div>
        <div className="grid grid-cols-2 items-end gap-4 sm:grid-cols-3">
          <NumberField label="Durasi (menit)" min={1} max={600} value={skb.durationMinutes} onChange={(v) => setSkb({ durationMinutes: num(v) })} />
          <NumberField label="Soal minimal" min={1} max={300} value={skb.minCount} onChange={(v) => setSkb({ minCount: num(v) })} />
          <NumberField label="Soal maksimal" min={1} max={300} value={skb.maxCount} onChange={(v) => setSkb({ maxCount: num(v) })} />
          <NumberField label="Poin benar" min={1} value={skb.correct} onChange={(v) => setSkb({ correct: num(v) })} />
          <NumberField label="Poin salah" max={0} value={skb.wrong} onChange={(v) => setSkb({ wrong: num(v) })} />
          <NumberField label="Passing grade" optional min={0} value={skb.passing} onChange={(passing) => setSkb({ passing })} />
        </div>
        <p className="text-sm text-muted">
          Kosongkan passing grade SKB kalau hasilnya cukup berupa nilai, tanpa status lolos.
        </p>
      </section>
      <SaveBar busy={busy} error={error} saved={saved} label="Simpan aturan tryout" />
    </form>
  );
}

function TierForm({ initial, onSaved }: { initial: Tier[]; onSaved: (tiers: Tier[]) => void }) {
  const [tiers, setTiers] = useState(initial);
  const [saved, setSaved] = useState(false);
  const { busy, error, run } = useAction();

  const patch = (id: number, change: Partial<Tier>) => {
    setSaved(false);
    setTiers(tiers.map((t) => (t.id === id ? { ...t, ...change } : t)));
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    run(async () => {
      await api("/admin/settings", { method: "PUT", json: { tiers } });
      onSaved(tiers);
      setSaved(true);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <section className="sheet p-4 sm:p-6">
        <h2 className="text-xl font-bold">Tier pengguna</h2>
        <p className="text-muted">
          Berlaku untuk semua pengguna di tier itu, kecuali yang diberi fitur khusus.
        </p>
        <div className="mt-4 divide-y divide-line">
          {tiers.map((tier) => (
            <fieldset key={tier.id} className="grid gap-x-8 gap-y-2 py-5 last:pb-0 md:grid-cols-[14rem_1fr]">
              <legend className="sr-only">Tier {tier.id}</legend>
              <Field label={`Nama tier ${tier.id}`}>
                {(id) => <input id={id} className="input" required maxLength={40} value={tier.name} onChange={(e) => patch(tier.id, { name: e.target.value })} />}
              </Field>
              <div className="grid sm:grid-cols-2">
                {FEATURE_KEYS.map((f) => (
                  <Check
                    key={f}
                    checked={tier.features.includes(f)}
                    onChange={(on) => patch(tier.id, { features: on ? [...tier.features, f] : tier.features.filter((x) => x !== f) })}
                  >
                    {FEATURES[f]}
                  </Check>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </section>
      <SaveBar busy={busy} error={error} saved={saved} label="Simpan tier" />
    </form>
  );
}
