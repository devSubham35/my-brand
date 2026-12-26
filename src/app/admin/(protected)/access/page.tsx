import { AdminAccess } from "@/components/admin/admin-access";
import { PageHeader } from "@/components/common/page-header";
import { pool } from "@/db";
import { adminEmailOtpEnabled, requireAdminPage } from "@/server/admin/auth";

export const metadata = { title: "Admin access" };

export default async function AccessPage() {
  const admin = await requireAdminPage();
  const [result, otp] = await Promise.all([
    pool.query<{ id: string; name: string | null; email: string; pending: boolean; invited: boolean; expired: boolean }>(
      `SELECT id,name,email,password_hash IS NULL AS pending, invitation_hash IS NOT NULL AS invited,
              invitation_hash IS NOT NULL AND invitation_expires_at<=now() AS expired
         FROM admins WHERE active OR invitation_hash IS NOT NULL ORDER BY email`,
    ),
    adminEmailOtpEnabled(),
  ]);
  return (
    <>
      <PageHeader title="Admin access" />
      <AdminAccess admins={result.rows} currentId={admin.id} otp={otp} />
    </>
  );
}
