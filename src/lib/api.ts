import useSWR, { type SWRConfiguration } from "swr";

export class RequestError extends Error {
  /** 0 berarti server tidak terjangkau. */
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function api<T = unknown>(
  path: string,
  options: { method?: string; json?: unknown; form?: FormData } = {},
): Promise<T> {
  const { json, form } = options;
  const res = await fetch(`/api${path}`, {
    method: options.method ?? (json !== undefined || form ? "POST" : "GET"),
    headers: json !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: json !== undefined ? JSON.stringify(json) : form,
  }).catch(() => {
    throw new RequestError(0, "Tidak bisa terhubung ke server. Periksa koneksi internetmu.");
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new RequestError(
      res.status,
      data?.error ?? "Server sedang bermasalah. Coba lagi sebentar.",
      data?.details,
    );
  }
  return data as T;
}

export function useApi<T>(path: string | null, config?: SWRConfiguration<T, RequestError>) {
  return useSWR<T, RequestError>(path, (key: string) => api<T>(key), {
    shouldRetryOnError: false,
    ...config,
  });
}

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Terjadi kesalahan.";
