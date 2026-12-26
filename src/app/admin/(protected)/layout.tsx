import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { requireAdminPage } from "@/server/admin/auth";

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminPage();
  return <DashboardShell email={admin.email} name={admin.name}>{children}</DashboardShell>;
}
