import { route } from "@/lib/server/api";
import { nextDrill } from "@/lib/server/attempts";

export const POST = route("user", ({ user, params }) => nextDrill(user, params.id));
