import { body, idParam, route } from "@/lib/server/api";
import { password, userInput } from "@/lib/server/schemas";
import { deleteUser, updateUser } from "@/lib/server/users";

export const PUT = route("admin", async ({ req, user, params }) => {
  const { password: secret, ...input } = await body(
    req,
    userInput.extend({ password: password.nullable() }),
  );
  await updateUser(idParam(params.id), input, secret, user.id);
});

export const DELETE = route("admin", ({ user, params }) => deleteUser(idParam(params.id), user.id));
