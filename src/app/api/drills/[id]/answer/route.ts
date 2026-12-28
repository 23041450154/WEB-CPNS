import { z } from "zod";
import { body, route } from "@/lib/server/api";
import { answerDrill } from "@/lib/server/attempts";

const schema = z.object({ no: z.int().min(1), choice: z.int().min(0).max(4) });

export const POST = route("user", async ({ req, user, params }) => {
  const { no, choice } = await body(req, schema);
  return answerDrill(params.id, user.id, no, choice);
});
