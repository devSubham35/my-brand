import { AdminAuthShell } from "@/components/admin/admin-auth-shell";
import { AdminResetForm } from "@/components/admin/admin-recovery-form";

export const metadata = { title: "Reset admin password", robots: { index: false, follow: false } };

export default function ResetAdminPasswordPage() {
  return (
    <AdminAuthShell title="Reset password">
      <AdminResetForm />
    </AdminAuthShell>
  );
}
