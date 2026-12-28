import { body, idParam, route } from "@/lib/server/api";
import { deleteSkbBank, getBank, updateSkbBank } from "@/lib/server/banks";
import { bankInput } from "@/lib/server/schemas";

export const GET = route("admin", ({ params }) => getBank(idParam(params.id)));

export const PUT = route("admin", async ({ req, params }) => {
  const { name, description } = await body(req, bankInput);
  await updateSkbBank(idParam(params.id), name, description);
});

export const DELETE = route("admin", ({ params }) => deleteSkbBank(idParam(params.id)));
