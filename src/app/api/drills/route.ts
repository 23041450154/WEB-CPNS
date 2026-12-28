import { z } from "zod";
import { body, route } from "@/lib/server/api";
import { startDrill } from "@/lib/server/attempts";

export const POST = route("user", async ({ req, user }) => {
  const { bankId } = await body(req, z.object({ bankId: z.int() }));
  return { id: await startDrill(user, bankId) };
});
