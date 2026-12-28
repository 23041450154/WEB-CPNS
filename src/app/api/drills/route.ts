import { z } from "zod";
import { body, route } from "@/lib/server/api";
import { startDrill } from "@/lib/server/attempts";

export const POST = route("user", async ({ req, user }) => {
  const { bankId, topic } = await body(
    req,
    z.object({ bankId: z.int(), topic: z.string().trim().min(1).max(200).nullable().default(null) }),
  );
  return { id: await startDrill(user, bankId, topic) };
});
