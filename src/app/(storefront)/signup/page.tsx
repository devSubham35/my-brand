import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { CustomerAuthShell } from "@/components/auth/customer-auth-shell";
import { SignupForm } from "@/components/auth/customer-auth-forms";
import { safeCustomerRedirect } from "@/lib/auth/safe-redirect";
import { getCustomerIdentity } from "@/server/customer/auth";

export const metadata: Metadata = { title: "Create account", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const query = await searchParams;
  const next = safeCustomerRedirect(typeof query.next === "string" ? query.next : undefined);
  if (await getCustomerIdentity()) redirect(next);
  return <CustomerAuthShell eyebrow="Join the crew" title="Create account" description="Your account protects checkout and keeps every new order linked to you." footer={<>Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-black text-primary hover:underline">Sign in</Link></>}><SignupForm next={next} /></CustomerAuthShell>;
}
