import { body, route } from "@/lib/server/api";
import { getTryout, saveAnswers } from "@/lib/server/attempts";
import { answersInput } from "@/lib/server/schemas";

export const GET = route("user", ({ user, params }) => getTryout(params.id, user.id));

export const PATCH = route("user", async ({ req, user, params }) => {
  const { answers } = await body(req, answersInput);
  return saveAnswers(params.id, user.id, answers);
});
