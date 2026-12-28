import { NextResponse } from "next/server";
import { z } from "zod";
import { body, route } from "@/lib/server/api";
import { login, setSessionCookie } from "@/lib/server/auth";
import { email } from "@/lib/server/schemas";

const schema = z.object({ email, password: z.string().min(1, "Kata sandi wajib diisi.").max(200) });

export const POST = route("public", async ({ req }) => {
  const input = await body(req, schema);
  const { token, user } = await login(input.email, input.password);
  const res = NextResponse.json({ role: user.role }, { headers: { "Cache-Control": "no-store" } });
  setSessionCookie(res, token);
  return res;
});
