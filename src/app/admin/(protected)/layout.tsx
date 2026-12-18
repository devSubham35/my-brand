import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdminPage } from "@/server/admin/auth";

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminPage();
  return <AdminShell email={admin.email}>{children}</AdminShell>;
}
