import type { Metadata } from "next";
import { Mail, UserRound } from "lucide-react";

import { ProfileName } from "@/components/account/profile-name";
import { requireCustomerPage } from "@/server/customer/auth";

export const metadata: Metadata = { title: "Account profile", robots: { index: false, follow: false } };

export default async function CustomerProfilePage() {
  const customer = await requireCustomerPage("/account/profile");
  return (
    <div>
      <h1>My profile</h1>
      <div className="account-profile">
        <section className="py-6">
          <h2 className="flex items-center gap-2 text-sm font-bold text-muted-foreground"><UserRound className="size-5" /> Full name</h2>
          <ProfileName name={customer.name} />
          <p className="mt-3 text-sm text-muted-foreground">Changing your name won’t change delivery details on existing orders.</p>
        </section>
        <section className="py-6">
          <h2 className="flex items-center gap-2 text-sm font-bold text-muted-foreground"><Mail className="size-5" /> Account email</h2>
          <p className="mt-3 font-extrabold">{customer.email}</p>
        </section>
      </div>
    </div>
  );
}
