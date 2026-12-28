import { useState } from "react";
import { errorMessage } from "./api";

/** Menjalankan aksi async sambil melacak status sibuk dan pesan galatnya. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, setError, run };
}
