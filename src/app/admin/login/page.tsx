import { redirect } from "next/navigation";

import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { BrandMark } from "@/components/brand/brand-mark";
import { auth } from "@/lib/auth/server";
import { getAdminIdentity } from "@/server/admin/auth";

export const metadata = { title: "Admin login" };

export default async function AdminLoginPage() {
  if (await getAdminIdentity()) redirect("/admin/dashboard");
  const { data: session } = await auth.getSession();
  return (
    <main className="diagonal-lime relative grid min-h-screen place-items-center overflow-hidden bg-secondary p-5">
      <section className="relative w-full max-w-md rounded-[2rem] border border-primary/10 bg-card p-7 shadow-xl sm:p-9">
        <div className="flex items-center gap-3"><div className="rounded-lg bg-primary p-1"><BrandMark compact className="size-11" /></div><div><p className="text-xs font-black uppercase tracking-[0.18em] text-muted-foreground">Private operations</p><h1 className="text-2xl font-black text-primary">Admin access</h1></div></div>
        {session?.user && (
          <p className="mt-7 rounded-xl bg-amber-50 p-4 text-sm font-bold leading-6 text-amber-900">
            You are signed in as {session.user.email}. Admin sign-in will securely switch accounts.
          </p>
        )}
        <AdminLoginForm
          switchAccount={Boolean(session?.user)}
          defaultEmail={process.env.NODE_ENV === "development" ? "mybrandadmin@yopmail.com" : ""}
        />
        <p className="mt-6 text-center text-xs leading-5 text-muted-foreground">There is no public administrator registration. Access is granted only through the one-time bootstrap command.</p>
      </section>
    </main>
  );
}
