import { route } from "@/lib/server/api";
import { finishDrill } from "@/lib/server/attempts";

export const POST = route("user", async ({ user, params }) => ({
  saved: await finishDrill(params.id, user.id),
}));
