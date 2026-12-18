import type { Metadata } from "next";
import { Mail, UserRound } from "lucide-react";

import { requireCustomerPage } from "@/server/customer/auth";

export const metadata: Metadata = { title: "Account profile", robots: { index: false, follow: false } };

export default async function CustomerProfilePage() {
  const customer = await requireCustomerPage("/account/profile");
  return <div><p className="text-xs font-black uppercase tracking-[0.18em] text-primary/45">Profile</p><h1 className="mt-2 text-4xl font-black tracking-[-0.045em] text-primary">Account information</h1><div className="mt-8 grid gap-4 sm:grid-cols-2"><div className="rounded-[2rem] border border-primary/10 bg-card p-6"><UserRound className="size-6 text-accent" /><p className="mt-5 text-xs font-black uppercase tracking-[0.14em] text-primary/45">Name</p><p className="mt-2 font-black text-primary">{customer.name}</p></div><div className="rounded-[2rem] border border-primary/10 bg-card p-6"><Mail className="size-6 text-accent" /><p className="mt-5 text-xs font-black uppercase tracking-[0.14em] text-primary/45">Email</p><p className="mt-2 break-all font-black text-primary">{customer.email}</p></div></div><p className="mt-6 max-w-2xl text-sm leading-6 text-muted-foreground">Profile identity is managed securely by Neon Auth. Delivery contact information is captured separately for each order.</p></div>;
}
