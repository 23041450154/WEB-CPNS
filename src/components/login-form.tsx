"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { clearCache } from "@/components/shell";
import { Field, Notice } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import type { Me } from "@/lib/types";
import { useAction } from "@/lib/use-action";

const homeFor = (role: Me["role"]) => (role === "admin" ? "/admin/soal" : "/beranda");

export function LoginForm() {
  const router = useRouter();
  const message = useSearchParams().get("pesan");
  const { data: me } = useApi<Me>("/auth/me");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const { busy, error, run } = useAction();

  useEffect(() => {
    if (me) router.replace(homeFor(me.role));
  }, [me, router]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    run(async () => {
      const { role } = await api<{ role: Me["role"] }>("/auth/login", {
        json: { email: email.trim(), password },
      });
      await clearCache();
      router.replace(homeFor(role));
    });
  }

  return (
    <form onSubmit={submit} className="sheet space-y-4 p-5 sm:p-6">
      <h2 className="text-xl font-bold">Masuk</h2>
      {error ? (
        <Notice tone="error">{error}</Notice>
      ) : (
        message && <Notice tone="warning">{message}</Notice>
      )}
      <Field label="Email atau username">
        {(id) => (
          <input
            id={id}
            className="input"
            type="text"
            autoCapitalize="none"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        )}
      </Field>
      <Field label="Kata sandi">
        {(id) => (
          <div className="relative">
            <input
              id={id}
              className="input pr-24"
              type={visible ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 px-3 text-sm font-semibold text-brand"
              onClick={() => setVisible(!visible)}
            >
              {visible ? "Sembunyikan" : "Lihat"}
            </button>
          </div>
        )}
      </Field>
      <button className="btn btn-primary w-full" disabled={busy}>
        {busy ? "Memeriksa…" : "Masuk"}
      </button>
      <p className="text-sm text-muted">Akun dibuat oleh admin. Hubungi admin kalau belum punya.</p>
    </form>
  );
}
