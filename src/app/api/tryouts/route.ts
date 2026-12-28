import { z } from "zod";
import { body, route } from "@/lib/server/api";
import { startTryout } from "@/lib/server/attempts";

const schema = z.object({ kind: z.enum(["SKD", "SKB"]), bankId: z.int().nullable().default(null) });

export const POST = route("user", async ({ req, user }) => {
  const { kind, bankId } = await body(req, schema);
  return { id: await startTryout(user, kind, kind === "SKD" ? null : bankId) };
});
