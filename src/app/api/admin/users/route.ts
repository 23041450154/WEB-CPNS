import { body, route } from "@/lib/server/api";
import { password, userInput } from "@/lib/server/schemas";
import { createUser, listUsers } from "@/lib/server/users";

export const GET = route("admin", () => listUsers());

export const POST = route("admin", async ({ req }) => {
  const { password: secret, ...input } = await body(req, userInput.extend({ password }));
  await createUser(input, secret);
});
