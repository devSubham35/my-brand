import type { Metadata } from "next";
import Link from "next/link";

import { CustomerAuthShell } from "@/components/auth/customer-auth-shell";
import { ForgotPasswordForm } from "@/components/auth/customer-auth-forms";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return <CustomerAuthShell eyebrow="Account recovery" title="Reset password" description="Enter your account email. For privacy, the response is the same whether or not an account exists." footer={<Link href="/?auth=login" className="font-black text-primary hover:underline">Return to sign in</Link>}><ForgotPasswordForm /></CustomerAuthShell>;
}
