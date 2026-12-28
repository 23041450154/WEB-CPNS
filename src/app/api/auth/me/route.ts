import { route } from "@/lib/server/api";
import type { Me } from "@/lib/types";

export const GET = route("user", ({ user }): Me => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  tierName: user.tierName,
  expiresOn: user.expiresOn,
  features: user.features,
}));
