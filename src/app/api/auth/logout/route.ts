import { NextResponse } from "next/server";
import { route } from "@/lib/server/api";
import { logout, setSessionCookie } from "@/lib/server/auth";

export const POST = route("public", async ({ req }) => {
  await logout(req);
  const res = NextResponse.json({ ok: true });
  setSessionCookie(res, "");
  return res;
});
