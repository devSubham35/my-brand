import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { CustomerAuthShell } from "@/components/auth/customer-auth-shell";
import { LoginForm } from "@/components/auth/customer-auth-forms";
import { safeCustomerRedirect } from "@/lib/auth/safe-redirect";
import { getCustomerIdentity } from "@/server/customer/auth";

export const metadata: Metadata = { title: "Customer login", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[]; error?: string | string[]; oauthError?: string | string[] }> }) {
  const query = await searchParams;
  const next = safeCustomerRedirect(typeof query.next === "string" ? query.next : undefined);
  const oauthError = typeof query.error === "string"
    ? query.error
    : typeof query.oauthError === "string"
      ? query.oauthError
      : undefined;
  if (await getCustomerIdentity()) redirect(next);
  return <CustomerAuthShell eyebrow="Welcome back" title="Sign in" description="Sign in to continue to checkout and securely view your BROS MAKHANA orders." footer={<>New here? <Link href={`/signup?next=${encodeURIComponent(next)}`} className="font-black text-primary hover:underline">Create an account</Link></>}><LoginForm next={next} oauthError={oauthError} /></CustomerAuthShell>;
}
