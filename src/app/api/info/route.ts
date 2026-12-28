import { route } from "@/lib/server/api";
import { getSettings } from "@/lib/server/banks";
import type { PublicInfo } from "@/lib/types";

/** Aturan ujian untuk halaman depan. Tidak memuat data peserta atau soal. */
export const GET = route("public", async (): Promise<PublicInfo> => ({ skd: (await getSettings()).skd }));
