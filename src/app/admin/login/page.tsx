import { redirect } from "next/navigation";

import { AdminAuthShell } from "@/components/admin/admin-auth-shell";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { adminEmailOtpEnabled, getAdminIdentity } from "@/server/admin/auth";

export const metadata = { title: "Admin login" };

export default async function AdminLoginPage() {
  if (await getAdminIdentity()) redirect("/admin/dashboard");
  const otp = await adminEmailOtpEnabled();
  return (
    <AdminAuthShell login title="Admin sign in" description={otp ? "Two-step verification is on." : "For store administrators only."}>
      <AdminLoginForm mode={otp ? "otp" : "password"} />
    </AdminAuthShell>
  );
}
