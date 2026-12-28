import { route } from "@/lib/server/api";
import { getDrill } from "@/lib/server/attempts";

export const GET = route("user", ({ user, params }) => getDrill(params.id, user.id));
