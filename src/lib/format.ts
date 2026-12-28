const dateTime = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" });
const dateOnly = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" });

export const formatDateTime = (ms: number) => dateTime.format(ms);
export const formatDate = (iso: string) => dateOnly.format(new Date(`${iso}T00:00:00Z`));

export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const parts = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
  return parts.map((n) => String(n).padStart(2, "0")).join(":");
}

export const LETTERS = ["A", "B", "C", "D", "E"];

const wibDate = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });

/** Tanggal hari ini di WIB sebagai YYYY-MM-DD. */
export const todayWib = () => wibDate.format(new Date());
