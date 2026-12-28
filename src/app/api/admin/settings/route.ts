import { z } from "zod";
import { body, route } from "@/lib/server/api";
import { getSettings, getTiers, saveSettings, saveTiers } from "@/lib/server/banks";
import { settingsInput, tiersInput } from "@/lib/server/schemas";

export const GET = route("admin", async () => ({ exam: await getSettings(), tiers: await getTiers() }));

export const PUT = route("admin", async ({ req }) => {
  const input = await body(
    req,
    z.object({ exam: settingsInput.optional(), tiers: tiersInput.optional() }),
  );
  if (input.exam) await saveSettings(input.exam);
  if (input.tiers) await saveTiers(input.tiers);
});
