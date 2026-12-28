import type { z } from "zod";
import type { AdminUser, Feature } from "../types";
import { all, isDuplicate, one, run, tx } from "./db";
import { ApiError } from "./errors";
import { hashPassword } from "./password";
import type { userInput } from "./schemas";

type UserInput = z.infer<typeof userInput>;

export async function listUsers(): Promise<AdminUser[]> {
  const rows = await all<{
    id: number;
    name: string;
    email: string;
    role: "admin" | "user";
    tier_id: number;
    expires_on: string | null;
    is_active: boolean;
    features: Feature[] | null;
    skb_access: number[] | null;
  }>("SELECT * FROM users ORDER BY created_at DESC, id DESC");
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    role: r.role,
    tierId: r.tier_id,
    expiresOn: r.expires_on,
    isActive: r.is_active,
    features: r.features,
    skbAccess: r.skb_access,
  }));
}

/** Urutannya mengikuti kolom name sampai skb_access di INSERT dan UPDATE di bawah. */
const toParams = (u: UserInput) => [
  u.name,
  u.email,
  u.role,
  u.tierId,
  u.expiresOn,
  u.isActive,
  u.features && JSON.stringify(u.features),
  u.skbAccess && JSON.stringify(u.skbAccess),
];

function explainDuplicate(error: unknown): never {
  if (isDuplicate(error)) throw new ApiError(409, "Email ini sudah dipakai akun lain.");
  throw error;
}

export async function createUser(input: UserInput, password: string) {
  await run(
    `INSERT INTO users (name, email, role, tier_id, expires_on, is_active, features, skb_access, password_hash, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    ...toParams(input),
    hashPassword(password),
    Date.now(),
  ).catch(explainDuplicate);
}

export async function updateUser(
  id: number,
  input: UserInput,
  password: string | null,
  actorId: number,
) {
  if (!(await one("SELECT 1 FROM users WHERE id = $1", id))) {
    throw new ApiError(404, "Pengguna tidak ditemukan.");
  }
  if (id === actorId && (input.role !== "admin" || !input.isActive)) {
    throw new ApiError(400, "Kamu tidak bisa mencabut akses admin akunmu sendiri.");
  }
  await tx(async () => {
    await run(
      `UPDATE users SET name = $1, email = $2, role = $3, tier_id = $4, expires_on = $5,
       is_active = $6, features = $7, skb_access = $8 WHERE id = $9`,
      ...toParams(input),
      id,
    );
    if (password) {
      await run("UPDATE users SET password_hash = $1 WHERE id = $2", hashPassword(password), id);
      if (id !== actorId) await run("DELETE FROM sessions WHERE user_id = $1", id);
    }
  }).catch(explainDuplicate);
}

export async function deleteUser(id: number, actorId: number) {
  if (id === actorId) throw new ApiError(400, "Kamu tidak bisa menghapus akunmu sendiri.");
  if (!(await run("DELETE FROM users WHERE id = $1", id))) {
    throw new ApiError(404, "Pengguna tidak ditemukan.");
  }
}
