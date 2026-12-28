import { z } from "zod";
import { body, route } from "@/lib/server/api";
import { changePassword } from "@/lib/server/auth";
import { password } from "@/lib/server/schemas";

const schema = z.object({ current: z.string().max(200), next: password });

export const POST = route("user", async ({ req, user }) => {
  const input = await body(req, schema);
  await changePassword(req, user.id, input.current, input.next);
});
