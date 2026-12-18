import type { Metadata } from "next";
import Link from "next/link";

import { CustomerAuthShell } from "@/components/auth/customer-auth-shell";
import { ResetPasswordForm } from "@/components/auth/customer-auth-forms";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false, follow: false } };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const query = await searchParams;
  const token = typeof query.token === "string" ? query.token : "";
  return <CustomerAuthShell eyebrow="Account recovery" title="New password" description={token ? "Choose a strong new password for your BROS MAKHANA account." : "This reset link is missing its secure token. Request a new password reset email."} footer={<Link href="/forgot-password" className="font-black text-primary hover:underline">Request another link</Link>}><ResetPasswordForm token={token} /></CustomerAuthShell>;
}
