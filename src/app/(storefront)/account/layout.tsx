import { House, ShoppingBag } from "lucide-react";
import Link from "next/link";

import { AccountNavigation } from "@/components/account/account-navigation";
import { CustomerLogoutButton } from "@/components/auth/customer-logout-button";
import { requireCustomerPage } from "@/server/customer/auth";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const customer = await requireCustomerPage("/account");
  return (
    <section className="store-page snack-width account-page">
      <div className="account-shell">
        <aside className="account-sidebar">
          <div className="account-identity">
            <span aria-hidden="true">{Array.from(customer.name.trim())[0]?.toUpperCase()}</span>
            <div className="min-w-0">
              <p className="font-extrabold">{customer.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">{customer.email}</p>
            </div>
          </div>
          <AccountNavigation />
          <nav className="account-store-links" aria-label="Store navigation">
            <Link href="/"><House aria-hidden="true" /> Back to home</Link>
            <Link href="/products"><ShoppingBag aria-hidden="true" /> Continue shopping</Link>
          </nav>
          <div className="account-logout"><CustomerLogoutButton /></div>
        </aside>
        <div className="account-content">{children}</div>
      </div>
    </section>
  );
}
