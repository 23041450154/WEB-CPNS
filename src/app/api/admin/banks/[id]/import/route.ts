import { z } from "zod";
import { idParam, route } from "@/lib/server/api";
import { addQuestions, getBank } from "@/lib/server/banks";
import { ApiError } from "@/lib/server/errors";
import { parseQuestions } from "@/lib/server/excel";

const MAX_BYTES = 10 * 1024 * 1024;

export const POST = route("admin", async ({ req, params }) => {
  const bank = await getBank(idParam(params.id));
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new ApiError(400, "Pilih file Excel dulu.");
  if (file.size > MAX_BYTES) throw new ApiError(413, "File Excel maksimal 10 MB.");
  const images = z.record(z.string(), z.string()).parse(JSON.parse(String(form.get("images") ?? "{}")));
  return addQuestions(bank, await parseQuestions(bank, await file.arrayBuffer(), images));
});
