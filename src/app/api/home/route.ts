import { route } from "@/lib/server/api";
import { listAttempts, runningTryout, skdSections, canSeeBank } from "@/lib/server/attempts";
import { getSettings, listBanks } from "@/lib/server/banks";
import type { HomeData } from "@/lib/types";

export const GET = route("user", async ({ user }): Promise<HomeData> => {
  const [settings, banks, sections, active, attempts] = await Promise.all([
    getSettings(),
    listBanks(),
    skdSections(),
    runningTryout(user.id),
    listAttempts(user.id, 20),
  ]);
  const skdBanks = banks.filter((b) => b.kind !== "SKB");
  const missing = sections
    .filter((s) => skdBanks.find((b) => b.id === s.bankId)!.total < s.count)
    .map((s) => s.code);
  return {
    settings,
    skd: { ready: missing.length === 0, missing },
    skdBanks,
    skbBanks: banks
      .filter((b) => canSeeBank(user, b))
      .map((b) => ({ ...b, ready: b.total >= settings.skb.minCount })),
    active,
    recent: attempts.filter((a) => a.mode === "tryout" && a.finishedAt).slice(0, 3),
  };
});
