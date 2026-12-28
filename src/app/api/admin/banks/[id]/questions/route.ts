import { body, idParam, route } from "@/lib/server/api";
import { addQuestions, getBank, listQuestions } from "@/lib/server/banks";
import { ApiError } from "@/lib/server/errors";
import { questionInput } from "@/lib/server/schemas";

export const GET = route("admin", async ({ req, params }) => {
  const query = req.nextUrl.searchParams;
  const page = Math.max(1, Math.trunc(Number(query.get("page"))) || 1);
  return listQuestions((await getBank(idParam(params.id))).id, query.get("q")?.trim() ?? "", page);
});

export const POST = route("admin", async ({ req, params }) => {
  const bank = await getBank(idParam(params.id));
  const { added } = await addQuestions(bank, [await body(req, questionInput(bank.kind))]);
  if (!added) throw new ApiError(409, "Soal yang sama persis sudah ada di bank ini.");
});
