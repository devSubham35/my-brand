import { AdminAuthShell } from "@/components/admin/admin-auth-shell";
import { InvitationForm } from "./invitation-form";

export const metadata = { title: "Admin invitation", robots: { index: false, follow: false } };

export default function InvitationPage() {
  return (
    <AdminAuthShell title="Admin invitation">
      <InvitationForm />
    </AdminAuthShell>
  );
}
