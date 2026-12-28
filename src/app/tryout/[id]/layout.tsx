import type { Metadata } from "next";
import { AuthGate } from "@/components/shell";

export const metadata: Metadata = { title: "Tryout" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AuthGate>{children}</AuthGate>;
}
