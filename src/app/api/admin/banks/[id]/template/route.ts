import { idParam, route } from "@/lib/server/api";
import { getBank } from "@/lib/server/banks";
import { buildTemplate } from "@/lib/server/excel";

export const GET = route("admin", async ({ params }) => {
  const bank = await getBank(idParam(params.id));
  const label = bank.kind === "SKB" ? `SKB-${bank.name.replace(/[^a-z0-9]+/gi, "-")}` : bank.kind;
  return new Response(new Uint8Array(await buildTemplate(bank)), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="template-${label}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
});
