import type { Metadata } from "next";

import { CheckoutForm } from "@/components/checkout/checkout-form";
import { requireCustomerPage } from "@/server/customer/auth";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const customer = await requireCustomerPage("/checkout");
  return (
    <section className="diagonal-lime relative bg-secondary px-5 py-10 sm:py-12">
      <div className="relative mx-auto max-w-6xl">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-primary/55">Almost there</p>
        <h1 className="mt-3 font-display text-5xl uppercase leading-[0.9] tracking-[-0.05em] text-primary sm:text-7xl">Checkout</h1>
        <p className="mt-4 max-w-xl text-sm leading-6 text-primary/65">Tell us where the crunch should land. Your stock is reserved only after the server securely creates the order.</p>
        <div className="mt-10"><CheckoutForm customerName={customer.name} customerEmail={customer.email} /></div>
      </div>
    </section>
  );
}
