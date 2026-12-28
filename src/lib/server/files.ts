import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { dataDir } from "./db";
import { ApiError } from "./errors";

const MAX_BYTES = 3 * 1024 * 1024;
const TYPES = { png: "image/png", jpg: "image/jpeg", gif: "image/gif", webp: "image/webp" } as const;
type Ext = keyof typeof TYPES;

/** Jenis file ditentukan dari isi, bukan dari nama atau header kiriman browser. */
function detect(bytes: Buffer): Ext | null {
  if (bytes.subarray(0, 4).toString("hex") === "89504e47") return "png";
  if (bytes.subarray(0, 3).toString("hex") === "ffd8ff") return "jpg";
  if (bytes.subarray(0, 4).toString("latin1") === "GIF8") return "gif";
  if (bytes.subarray(0, 4).toString("latin1") === "RIFF" && bytes.subarray(8, 12).toString("latin1") === "WEBP") {
    return "webp";
  }
  return null;
}

const uploadsDir = () => path.join(dataDir(), "uploads");

export async function saveImage(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new ApiError(413, `Gambar ${file.name} melebihi 3 MB.`);
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = detect(bytes);
  if (!ext) throw new ApiError(400, `${file.name} bukan gambar PNG, JPG, GIF, atau WebP.`);
  const name = `${randomUUID()}.${ext}`;
  await mkdir(uploadsDir(), { recursive: true });
  await writeFile(path.join(uploadsDir(), name), bytes);
  return `/api/files/${name}`;
}

export async function readImage(name: string): Promise<Response> {
  const match = /^[0-9a-f-]{36}\.(png|jpg|gif|webp)$/.exec(name);
  if (!match) throw new ApiError(404, "Gambar tidak ditemukan.");
  const bytes = await readFile(path.join(uploadsDir(), name)).catch(() => {
    throw new ApiError(404, "Gambar tidak ditemukan.");
  });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": TYPES[match[1] as Ext],
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
