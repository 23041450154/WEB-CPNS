import { route } from "@/lib/server/api";
import { listTopics } from "@/lib/server/banks";

export const GET = route("user", () => listTopics());
