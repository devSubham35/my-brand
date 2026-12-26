import { Check, ChevronRight, CreditCard, MapPin } from "lucide-react";
import type { Metadata } from "next";

import { OpenCartButton } from "@/components/cart/open-cart-button";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { requireCustomerPage } from "@/server/customer/auth";
import { getLatestCheckout } from "@/server/customer/account-service";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const customer = await requireCustomerPage("/checkout");
  const latestOrder = await getLatestCheckout(customer.authUserId);
  return (
    <section className="store-page snack-width checkout">
      <header className="checkout-header">
        <h1 className="snack-title">Checkout<span className="snack-rays" aria-hidden="true" /></h1>
        <ol aria-label="Checkout progress">
          <li><OpenCartButton><Check />Bag</OpenCartButton></li>
          <li aria-current="step"><ChevronRight /><span><MapPin />Delivery</span></li>
          <li><ChevronRight /><CreditCard />Payment</li>
        </ol>
      </header>
      <CheckoutForm
        key={JSON.stringify([customer.authUserId, latestOrder?.reference])}
        customerId={customer.authUserId}
        customerName={customer.name}
        customerEmail={customer.email}
        latestOrder={latestOrder}
      />
    </section>
  );
}
