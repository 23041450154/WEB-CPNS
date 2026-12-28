"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import { mutate } from "swr";
import { LoadState } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { BRAND } from "@/lib/brand";
import type { Me } from "@/lib/types";

const MeContext = createContext<Me | null>(null);

/** Null untuk pengunjung yang belum masuk. */
export const useVisitor = () => useContext(MeContext);

export function useMe(): Me {
  const me = useContext(MeContext);
  if (!me) throw new Error("useMe dipakai di luar AuthGate");
  return me;
}

export const clearCache = () => mutate(() => true, undefined, { revalidate: false });

export function AuthGate({ admin, children }: { admin?: boolean; children: ReactNode }) {
  const router = useRouter();
  const { data: me, error, mutate: reload } = useApi<Me>("/auth/me");
  const loggedOut = error?.status === 401;
  const wrongRole = Boolean(admin && me && me.role !== "admin");

  useEffect(() => {
    if (loggedOut) router.replace(`/masuk?pesan=${encodeURIComponent(error!.message)}`);
    else if (wrongRole) router.replace("/beranda");
  }, [loggedOut, wrongRole, error, router]);

  // Sesi yang sudah terbuka tetap tampil walau pengecekan ulang gagal karena koneksi putus.
  if (!me || loggedOut || wrongRole) {
    return <LoadState what="akunmu" error={loggedOut ? undefined : error} retry={() => reload()} />;
  }
  return <MeContext value={me}>{children}</MeContext>;
}

const PUBLIC_NAV = [
  { href: "/", label: "Beranda" },
  { href: "/materi", label: "Materi" },
];

/** Halaman yang boleh dibuka tanpa akun. Peserta yang sudah masuk tetap melihat menu lengkapnya. */
export function PublicShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { data: me } = useApi<Me>("/auth/me");
  if (me && pathname !== "/") {
    return (
      <MeContext value={me}>
        <Shell area="peserta">{children}</Shell>
      </MeContext>
    );
  }
  return (
    <MeContext value={me ?? null}>
      <div className="min-h-dvh">
        <header className="border-b border-line bg-sheet">
          <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-center gap-x-2 px-4 sm:gap-x-8 sm:px-6">
            <Link href="/" className="flex min-h-14 items-center font-bold text-brand">
              {BRAND}
            </Link>
            <nav aria-label="Menu utama" className="order-last -mx-1 flex w-full gap-1 sm:order-none sm:w-auto">
              {PUBLIC_NAV.map(({ href, label }) => {
                const current = href === "/" ? pathname === "/" : pathname.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={current ? "page" : undefined}
                    className={`flex min-h-12 items-center border-b-3 px-2 sm:min-h-14 sm:px-3 ${
                      current ? "border-brand font-bold text-brand" : "border-transparent text-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </Link>
                );
              })}
            </nav>
            <Link href={me ? "/beranda" : "/masuk"} className="btn btn-plain ml-auto">
              {me ? "Ke halaman tryout" : "Masuk"}
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">{children}</main>
      </div>
    </MeContext>
  );
}

const NAV = {
  peserta: [
    { href: "/beranda", label: "Tryout" },
    { href: "/materi", label: "Materi" },
    { href: "/drilling", label: "Drilling" },
    { href: "/riwayat", label: "Riwayat" },
    { href: "/akun", label: "Akun" },
  ],
  admin: [
    { href: "/admin/soal", label: "Bank soal" },
    { href: "/admin/pengguna", label: "Pengguna" },
    { href: "/admin/pengaturan", label: "Pengaturan" },
  ],
};

export function Shell({ area, children }: { area: keyof typeof NAV; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const me = useMe();

  async function signOut() {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/");
    await clearCache();
  }

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line bg-sheet">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 px-4 sm:gap-x-8 sm:px-6">
          <Link href={NAV[area][0].href} className="flex min-h-14 items-center font-bold text-brand">
            {BRAND}
            {area === "admin" && <span className="ml-2 font-normal text-muted">Admin</span>}
          </Link>
          <nav
            aria-label="Menu utama"
            className="order-last -mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto"
          >
            {NAV[area].map(({ href, label }) => {
              const current = pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={current ? "page" : undefined}
                  className={`flex min-h-12 items-center border-b-3 px-2 whitespace-nowrap sm:min-h-14 sm:px-3 ${
                    current
                      ? "border-brand font-bold text-brand"
                      : "border-transparent text-muted hover:text-ink"
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-1 text-sm">
            {me.role === "admin" && (
              <Link
                href={area === "admin" ? "/beranda" : "/admin/soal"}
                className="flex min-h-11 items-center px-2 text-muted hover:text-ink"
              >
                {area === "admin" ? "Sisi peserta" : "Ke admin"}
              </Link>
            )}
            <button type="button" className="min-h-11 px-2 text-muted hover:text-ink" onClick={signOut}>
              Keluar
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}
