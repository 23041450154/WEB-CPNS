import { body, route } from "@/lib/server/api";
import { createSkbBank, listBanks } from "@/lib/server/banks";
import { bankInput } from "@/lib/server/schemas";

export const GET = route("admin", () => listBanks());

export const POST = route("admin", async ({ req }) => {
  const { name, description } = await body(req, bankInput);
  return createSkbBank(name, description);
});
