import { body, idParam, route } from "@/lib/server/api";
import { deleteQuestion, getBank, getQuestion, updateQuestion } from "@/lib/server/banks";
import { questionInput } from "@/lib/server/schemas";

export const PUT = route("admin", async ({ req, params }) => {
  const question = await getQuestion(idParam(params.id));
  const { kind } = await getBank(question.bankId);
  await updateQuestion(question.id, kind, await body(req, questionInput(kind)));
});

export const DELETE = route("admin", ({ params }) => deleteQuestion(idParam(params.id)));
