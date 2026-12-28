import { route } from "@/lib/server/api";
import { readImage } from "@/lib/server/files";

export const GET = route("user", ({ params }) => readImage(params.name));
