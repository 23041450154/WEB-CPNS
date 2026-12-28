import { createHash, randomBytes } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { todayWib } from "../format";
import { FEATURE_KEYS, type Feature, type Me } from "../types";
import { one, run, tx } from "./db";
import { ApiError } from "./errors";
import { hashPassword, verifyPassword } from "./password";

const COOKIE = "cpns_session";
const SESSION_DAYS = 14;
const DAY_MS = 86_400_000;

export type SessionUser = Me & { skbAccess: number[] | null };

type UserRow = {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: "admin" | "user";
  expires_on: string | null;
  is_active: boolean;
  features: Feature[] | null;
  skb_access: number[] | null;
  tier_name: string;
  tier_features: Feature[];
};

const SELECT_USER = `SELECT u.*, t.name AS tier_name, t.features AS tier_features
  FROM users u JOIN tiers t ON t.id = u.tier_id`;

/** Alasan akun ditolak, atau null kalau boleh masuk. Masa aktif berlaku sampai akhir hari WIB. */
function blockedReason(row: UserRow): string | null {
  if (!row.is_active) return "Akun ini dinonaktifkan. Hubungi admin.";
  if (row.role === "user" && row.expires_on && row.expires_on < todayWib()) {
    return "Masa aktif akun sudah habis. Hubungi admin untuk memperpanjang.";
  }
  return null;
}

function toSessionUser(row: UserRow): SessionUser {
  const isAdmin = row.role === "admin";
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    tierName: row.tier_name,
    expiresOn: row.expires_on,
    features: isAdmin ? FEATURE_KEYS : (row.features ?? row.tier_features),
    skbAccess: isAdmin ? null : row.skb_access,
  };
}

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function currentUser(req: NextRequest): Promise<SessionUser> {
  const token = req.cookies.get(COOKIE)?.value;
  const row =
    token &&
    (await one<UserRow>(
      `${SELECT_USER} JOIN sessions s ON s.user_id = u.id WHERE s.token_hash = $1 AND s.expires_at > $2`,
      hashToken(token),
      Date.now(),
    ));
  if (!row) throw new ApiError(401, "Sesi berakhir. Silakan masuk lagi.");
  const reason = blockedReason(row);
  if (reason) throw new ApiError(401, reason);
  return toSessionUser(row);
}

export function requireFeature(user: SessionUser, feature: Feature) {
  if (!user.features.includes(feature)) {
    throw new ApiError(403, "Fitur ini belum terbuka untuk akunmu. Hubungi admin.");
  }
}

const MAX_FAILURES = 10;
const FAILURE_WINDOW_MS = 10 * 60_000;
const failures = new Map<string, { count: number; resetAt: number }>();

function assertNotThrottled(email: string) {
  const now = Date.now();
  if (failures.size > 5000) {
    for (const [key, entry] of failures) if (entry.resetAt < now) failures.delete(key);
  }
  const entry = failures.get(email);
  if (entry && entry.resetAt > now && entry.count >= MAX_FAILURES) {
    throw new ApiError(429, "Terlalu banyak percobaan masuk. Coba lagi 10 menit lagi.");
  }
}

function recordFailure(email: string) {
  const now = Date.now();
  const entry = failures.get(email);
  if (entry && entry.resetAt > now) entry.count++;
  else failures.set(email, { count: 1, resetAt: now + FAILURE_WINDOW_MS });
}

const DUMMY_HASH = hashPassword("tidak-dipakai");

export async function login(email: string, password: string) {
  assertNotThrottled(email);
  const row = await one<UserRow>(`${SELECT_USER} WHERE u.email = $1`, email);
  // Tetap menghitung hash saat email tidak ada, supaya waktu respons tidak membocorkan email terdaftar.
  const valid = await verifyPassword(password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !valid) {
    recordFailure(email);
    throw new ApiError(401, "Email, username, atau kata sandi salah.");
  }
  failures.delete(email);
  const reason = blockedReason(row);
  if (reason) throw new ApiError(403, reason);

  const token = randomBytes(32).toString("base64url");
  const now = Date.now();
  await run("DELETE FROM sessions WHERE expires_at < $1", now);
  await run(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)",
    hashToken(token),
    row.id,
    now + SESSION_DAYS * DAY_MS,
  );
  return { token, user: toSessionUser(row) };
}

export function setSessionCookie(res: NextResponse, token: string) {
  res.cookies.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: token ? SESSION_DAYS * 86_400 : 0,
  });
}

export async function logout(req: NextRequest) {
  const token = req.cookies.get(COOKIE)?.value;
  if (token) await run("DELETE FROM sessions WHERE token_hash = $1", hashToken(token));
}

export async function changePassword(req: NextRequest, userId: number, current: string, next: string) {
  const row = await one<{ password_hash: string }>(
    "SELECT password_hash FROM users WHERE id = $1",
    userId,
  );
  if (!row || !(await verifyPassword(current, row.password_hash))) {
    throw new ApiError(400, "Kata sandi lama salah.");
  }
  await tx(async () => {
    await run("UPDATE users SET password_hash = $1 WHERE id = $2", hashPassword(next), userId);
    await run(
      "DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2",
      userId,
      hashToken(req.cookies.get(COOKIE)?.value ?? ""),
    );
  });
}
