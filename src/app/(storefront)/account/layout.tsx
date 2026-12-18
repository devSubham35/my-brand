import { AccountNavigation } from "@/components/account/account-navigation";
import { CustomerLogoutButton } from "@/components/auth/customer-logout-button";
import { requireCustomerPage } from "@/server/customer/auth";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const customer = await requireCustomerPage("/account");
  return <section className="bg-background px-5 py-8 sm:px-8 sm:py-10 lg:px-12"><div className="mx-auto max-w-6xl"><div className="rounded-[2rem] bg-primary p-6 text-white sm:flex sm:items-center sm:justify-between sm:p-7"><div><p className="text-xs font-black uppercase tracking-[0.18em] text-accent">BROS account</p><p className="mt-2 text-2xl font-black">Hi, {customer.name}</p><p className="mt-1 text-sm text-white/55">{customer.email}</p></div><div className="mt-5 sm:mt-0"><CustomerLogoutButton /></div></div><div className="mt-5 grid gap-7 lg:grid-cols-[10rem_minmax(0,1fr)] lg:items-start"><AccountNavigation /><main className="min-w-0">{children}</main></div></div></section>;
}
