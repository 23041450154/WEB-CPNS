"use client";

import { useState } from "react";
import { Check, Dialog, Field, Notice } from "@/components/ui";
import { api } from "@/lib/api";
import { FEATURE_KEYS, FEATURES, type AdminUser, type Bank, type Tier } from "@/lib/types";
import { useAction } from "@/lib/use-action";

const toggle = <T,>(list: T[], value: T, on: boolean) => (on ? [...list, value] : list.filter((v) => v !== value));

function randomPassword() {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  // 248 = kelipatan 31 terbesar di bawah 256, supaya semua huruf punya peluang yang sama.
  const bytes = [...crypto.getRandomValues(new Uint8Array(64))].filter((b) => b < 248);
  return bytes.slice(0, 12).map((b) => alphabet[b % alphabet.length]).join("");
}

export function UserForm({
  user,
  isSelf,
  tiers,
  skbBanks,
  onClose,
  onSaved,
}: {
  user?: AdminUser;
  isSelf: boolean;
  tiers: Tier[];
  skbBanks: Bank[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<Omit<AdminUser, "id">>(
    user ?? {
      name: "",
      email: "",
      role: "user",
      tierId: 1,
      expiresOn: null,
      isActive: true,
      features: null,
      skbAccess: null,
    },
  );
  const [password, setPassword] = useState("");
  const [deleting, setDeleting] = useState(false);
  const { busy, error, run } = useAction();
  const set = (change: Partial<typeof form>) => setForm({ ...form, ...change });

  const tier = tiers.find((t) => t.id === form.tierId)!;
  const features = form.features ?? tier.features;
  const skbAccess = form.skbAccess ?? skbBanks.map((b) => b.id);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    run(async () => {
      const { name, role, tierId, expiresOn, isActive } = form;
      const json = {
        name,
        email: form.email.trim(),
        role,
        tierId,
        expiresOn,
        isActive,
        features: form.features,
        skbAccess: form.skbAccess,
        password: password || null,
      };
      if (user) await api(`/admin/users/${user.id}`, { method: "PUT", json });
      else await api("/admin/users", { json });
      onSaved();
    });
  }

  if (deleting && user) {
    return (
      <Dialog title={`Hapus akun ${user.name}?`} onClose={onClose}>
        <div className="space-y-4">
          <p>
            Akun dan seluruh riwayat tryout-nya dihapus permanen. Kalau hanya ingin menutup akses, cukup
            nonaktifkan akunnya.
          </p>
          {error && <Notice tone="error">{error}</Notice>}
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" className="btn btn-plain" onClick={() => setDeleting(false)}>
              Kembali
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await api(`/admin/users/${user.id}`, { method: "DELETE" });
                  onSaved();
                })
              }
            >
              Hapus permanen
            </button>
          </div>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog wide title={user ? "Ubah akun" : "Buat akun"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-6" autoComplete="off">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama">
            {(id) => <input id={id} className="input" required maxLength={100} value={form.name} onChange={(e) => set({ name: e.target.value })} />}
          </Field>
          <Field label="Email atau username">
            {(id) => <input id={id} className="input" type="text" autoCapitalize="none" required value={form.email} onChange={(e) => set({ email: e.target.value })} />}
          </Field>
          <Field
            label={user ? "Kata sandi baru" : "Kata sandi"}
            hint={user ? "Kosongkan kalau tidak diganti." : "Minimal 8 karakter. Catat dulu, karena tidak bisa dilihat lagi setelah disimpan."}
          >
            {(id, hintId) => (
              <div className="flex gap-2">
                <input id={id} aria-describedby={hintId} className="input" type="text" autoComplete="off" spellCheck={false} minLength={8} required={!user} value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" className="btn btn-plain px-3" onClick={() => setPassword(randomPassword())}>
                  Acak
                </button>
              </div>
            )}
          </Field>
          <Field label="Peran" hint={isSelf ? "Peran akunmu sendiri tidak bisa diubah." : undefined}>
            {(id) => (
              <select id={id} className="input" disabled={isSelf} value={form.role} onChange={(e) => set({ role: e.target.value as AdminUser["role"] })}>
                <option value="user">Peserta</option>
                <option value="admin">Admin</option>
              </select>
            )}
          </Field>
        </div>

        {form.role === "user" ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Tier">
                {(id) => (
                  <select id={id} className="input" value={form.tierId} onChange={(e) => set({ tierId: Number(e.target.value) })}>
                    {tiers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label="Aktif sampai" hint="Berlaku sampai akhir hari (WIB). Kosong berarti tanpa batas.">
                {(id, hintId) => (
                  <input id={id} aria-describedby={hintId} className="input" type="date" value={form.expiresOn ?? ""} onChange={(e) => set({ expiresOn: e.target.value || null })} />
                )}
              </Field>
            </div>

            <fieldset>
              <legend className="font-semibold">Fitur yang terbuka</legend>
              <Check checked={form.features === null} onChange={(on) => set({ features: on ? null : tier.features })}>
                Ikuti tier {tier.name}
              </Check>
              <div className="grid border-t border-line pt-1 sm:grid-cols-2">
                {FEATURE_KEYS.map((f) => (
                  <Check key={f} disabled={form.features === null} checked={features.includes(f)} onChange={(on) => set({ features: toggle(features, f, on) })}>
                    {FEATURES[f]}
                  </Check>
                ))}
              </div>
            </fieldset>

            {skbBanks.length > 0 && (
              <fieldset>
                <legend className="font-semibold">Bidang SKB yang terbuka</legend>
                <Check checked={form.skbAccess === null} onChange={(on) => set({ skbAccess: on ? null : [] })}>
                  Semua bidang, termasuk yang ditambahkan nanti
                </Check>
                <div className="grid border-t border-line pt-1 sm:grid-cols-2">
                  {skbBanks.map((b) => (
                    <Check key={b.id} disabled={form.skbAccess === null} checked={skbAccess.includes(b.id)} onChange={(on) => set({ skbAccess: toggle(skbAccess, b.id, on) })}>
                      {b.name}
                    </Check>
                  ))}
                </div>
              </fieldset>
            )}
          </>
        ) : (
          <p className="text-muted">Admin bisa memakai semua fitur dan tidak punya masa aktif.</p>
        )}

        {!isSelf && (
          <Check checked={form.isActive} onChange={(isActive) => set({ isActive })}>
            Akun aktif dan bisa masuk
          </Check>
        )}
        {error && <Notice tone="error">{error}</Notice>}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {user && !isSelf && (
            <button type="button" className="btn -ml-4 text-danger hover:bg-danger-soft" onClick={() => setDeleting(true)}>
              Hapus akun
            </button>
          )}
          <button className="btn btn-primary ml-auto" disabled={busy}>
            {user ? "Simpan perubahan" : "Buat akun"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
