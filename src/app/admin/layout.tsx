import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AdminShell } from "@/components/admin/shell";
import { requireAdminPage } from "@/lib/auth/page";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | JavaMifi Admin" }, robots: { index: false, follow: false } };
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await requireAdminPage();
  return <AdminShell email={session.email}>{children}</AdminShell>;
}
