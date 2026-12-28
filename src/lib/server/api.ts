import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { currentUser, type SessionUser } from "./auth";
import { ApiError } from "./errors";

z.config(z.locales.id());

type Access = "public" | "user" | "admin";
type Context<A extends Access> = {
  req: NextRequest;
  user: A extends "public" ? SessionUser | null : SessionUser;
  params: Record<string, string>;
};

function fail(status: number, message: string, details?: unknown) {
  return NextResponse.json(
    { error: message, details },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export function route<A extends Access>(
  access: A,
  handler: (ctx: Context<A>) => unknown,
) {
  return async (req: NextRequest, { params }: { params: Promise<Record<string, string>> }) => {
    try {
      const user = access === "public" ? null : await currentUser(req);
      if (access === "admin" && user?.role !== "admin") {
        throw new ApiError(403, "Halaman ini khusus admin.");
      }
      const result = await handler({ req, user, params: await params } as Context<A>);
      if (result instanceof Response) return result;
      return NextResponse.json(result ?? { ok: true }, {
        headers: { "Cache-Control": "no-store" },
      });
    } catch (error) {
      if (error instanceof ApiError) return fail(error.status, error.message, error.details);
      if (error instanceof ZodError) {
        const issue = error.issues[0];
        return fail(400, issue.message, { field: issue.path.join(".") });
      }
      console.error(error);
      return fail(500, "Terjadi kesalahan di server. Coba lagi sebentar.");
    }
  };
}

export async function body<T extends z.ZodType>(req: NextRequest, schema: T): Promise<z.infer<T>> {
  const raw = await req.json().catch(() => {
    throw new ApiError(400, "Isi permintaan tidak terbaca.");
  });
  return schema.parse(raw);
}

export function idParam(value: string): number {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) throw new ApiError(404, "Data tidak ditemukan.");
  return id;
}
