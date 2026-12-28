import { route } from "@/lib/server/api";
import { ApiError } from "@/lib/server/errors";
import { saveImage } from "@/lib/server/files";

export const POST = route("admin", async ({ req }) => {
  const file = (await req.formData()).get("file");
  if (!(file instanceof File)) throw new ApiError(400, "Pilih gambar dulu.");
  return { url: await saveImage(file) };
});
