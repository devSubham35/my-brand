import type { Metadata } from "next";

import { CartView } from "@/components/cart/cart-view";

export const metadata: Metadata = {
  title: "Your Bag",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <section className="bg-background px-5 py-10 sm:px-8 sm:py-12 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <p className="text-xs font-black uppercase tracking-[0.22em] text-primary/55">Your selection</p>
        <h1 className="mt-3 font-display text-6xl uppercase tracking-[-0.07em] text-primary sm:text-8xl">The crunch bag.</h1>
        <div className="mt-8"><CartView /></div>
      </div>
    </section>
  );
}
