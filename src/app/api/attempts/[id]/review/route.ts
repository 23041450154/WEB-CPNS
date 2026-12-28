import { route } from "@/lib/server/api";
import { getReview } from "@/lib/server/attempts";

export const GET = route("user", ({ user, params }) => getReview(params.id, user));
