import { route } from "@/lib/server/api";
import { listAttempts } from "@/lib/server/attempts";

export const GET = route("user", ({ user }) => listAttempts(user.id));
