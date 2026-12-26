import { AdminAuthShell } from "@/components/admin/admin-auth-shell";
import { AdminRecoveryForm } from "@/components/admin/admin-recovery-form";

export const metadata = { title: "Forgot admin password", robots: { index: false, follow: false } };

export default function ForgotAdminPasswordPage() {
  return (
    <AdminAuthShell title="Forgot password?" description="Enter your admin email to request a six-digit reset code.">
      <AdminRecoveryForm />
    </AdminAuthShell>
  );
}
