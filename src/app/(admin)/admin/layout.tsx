import type { Metadata } from "next";
import { AuthGate, Shell } from "@/components/shell";

export const metadata: Metadata = { title: "Admin" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate admin>
      <Shell area="admin">{children}</Shell>
    </AuthGate>
  );
}
