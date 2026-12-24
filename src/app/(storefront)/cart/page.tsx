import { Asterisk } from "lucide-react";
import type { Metadata } from "next";

import { CartView } from "@/components/cart/cart-view";

export const metadata: Metadata = {
  title: "Your Bag",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <section className="store-page snack-width purchase-page">
      <div className="mx-auto max-w-7xl">
        <p className="snack-eyebrow"><Asterisk />Your selection</p>
        <h1 className="snack-title">The crunch <em>bag.</em></h1>
        <div className="mt-8"><CartView /></div>
      </div>
    </section>
  );
}
