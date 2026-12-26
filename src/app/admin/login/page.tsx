import { ArrowLeft } from "lucide-react";
import Link from "next/link";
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
    <main className="admin-login grid min-h-dvh place-items-center px-4 py-8">
      <div className="grid w-full min-w-0 max-w-md gap-6">
        <section aria-labelledby="login-title" className="min-w-0 overflow-hidden rounded-3xl bg-card shadow-[0_18px_50px_-16px_rgba(71,38,12,0.24)] ring-1 ring-primary/10">
          <header className="flex justify-center border-b-4 border-accent py-5">
            <BrandMark className="h-20" sizes="140px" />
          </header>
          <div className="px-6 py-8 sm:px-10 sm:py-9">
            <h1 id="login-title" className="text-center text-3xl font-extrabold tracking-tight text-primary">Admin sign in</h1>
            <p className="mt-2 text-center text-sm leading-5 text-muted-foreground">For store administrators only.</p>
            {session?.user && (
              <p className="mt-5 rounded-lg bg-secondary p-3 text-sm leading-6 wrap-anywhere">
                You’re signed in as {session.user.email}. Signing in here will switch accounts.
              </p>
            )}
            <AdminLoginForm
              switchAccount={Boolean(session?.user)}
              defaultEmail={process.env.NODE_ENV === "development" ? "mybrandadmin@yopmail.com" : ""}
            />
          </div>
        </section>
        <Link href="/" className="inline-flex items-center gap-2 justify-self-center rounded-sm text-sm font-bold text-muted-foreground hover:text-primary focus-visible:outline-ring">
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to store
        </Link>
      </div>
    </main>
  );
}
