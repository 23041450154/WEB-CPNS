"use client";

import { useState } from "react";
import { useMe } from "@/components/shell";
import { LoadState } from "@/components/ui";
import { UserForm } from "@/components/user-form";
import { useApi } from "@/lib/api";
import { formatDate, todayWib } from "@/lib/format";
import type { AdminUser, Bank, ExamSettings, Tier } from "@/lib/types";

function status(user: AdminUser): { label: string; bad: boolean } {
  if (!user.isActive) return { label: "Nonaktif", bad: true };
  if (user.role === "admin") return { label: "Admin", bad: false };
  if (!user.expiresOn) return { label: "Tanpa batas waktu", bad: false };
  if (user.expiresOn < todayWib()) return { label: `Habis ${formatDate(user.expiresOn)}`, bad: true };
  return { label: `Sampai ${formatDate(user.expiresOn)}`, bad: false };
}

export default function UsersPage() {
  const me = useMe();
  const users = useApi<AdminUser[]>("/admin/users");
  const settings = useApi<{ exam: ExamSettings; tiers: Tier[] }>("/admin/settings");
  const banks = useApi<Bank[]>("/admin/banks");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<AdminUser | "new" | null>(null);

  if (!users.data || !settings.data || !banks.data) {
    return (
      <LoadState
        what="pengguna"
        error={users.error ?? settings.error ?? banks.error}
        retry={() => {
          users.mutate();
          settings.mutate();
          banks.mutate();
        }}
      />
    );
  }

  const { tiers } = settings.data;
  const needle = search.trim().toLowerCase();
  const shown = users.data.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(needle));

  return (
    <div className="max-w-4xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Pengguna</h1>
        <button type="button" className="btn btn-primary" onClick={() => setEditing("new")}>
          Buat akun
        </button>
      </div>
      <input type="search" aria-label="Cari pengguna" placeholder="Cari nama atau email" className="input mb-4" value={search} onChange={(e) => setSearch(e.target.value)} />
      {shown.length === 0 ? (
        <p className="py-10 text-center text-muted">Tidak ada pengguna yang cocok dengan &quot;{search}&quot;.</p>
      ) : (
        <ul className="sheet divide-y divide-line">
          {shown.map((user) => {
            const { label, bad } = status(user);
            return (
              <li key={user.id}>
                <button type="button" onClick={() => setEditing(user)} className="grid w-full gap-x-6 gap-y-1 px-4 py-3 text-left hover:bg-page sm:grid-cols-[1fr_9rem_13rem] sm:items-center sm:px-5">
                  <span className="min-w-0">
                    <span className="block font-semibold break-words">
                      {user.name}
                      {user.id === me.id && <span className="font-normal text-muted"> (kamu)</span>}
                    </span>
                    <span className="block text-sm break-all text-muted">{user.email}</span>
                  </span>
                  <span className="text-sm">
                    {user.role === "user" && `Tier ${tiers.find((t) => t.id === user.tierId)?.name}`}
                    {user.features && <span className="block text-muted">Fitur khusus</span>}
                  </span>
                  <span className={`text-sm sm:text-right ${bad ? "font-semibold text-danger" : ""}`}>{label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {editing && (
        <UserForm
          user={editing === "new" ? undefined : editing}
          isSelf={editing !== "new" && editing.id === me.id}
          tiers={tiers}
          skbBanks={banks.data.filter((b) => b.kind === "SKB")}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            users.mutate();
          }}
        />
      )}
    </div>
  );
}
