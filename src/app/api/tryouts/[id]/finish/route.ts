import { body, route } from "@/lib/server/api";
import { finishTryout } from "@/lib/server/attempts";
import { answersInput } from "@/lib/server/schemas";

export const POST = route("user", async ({ req, user, params }) => {
  const { answers } = await body(req, answersInput);
  await finishTryout(params.id, user.id, answers);
});
