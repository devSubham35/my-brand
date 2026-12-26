import { eq } from "drizzle-orm";
import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";

import { OrderProgress } from "@/components/account/order-progress";
import { PolicyPage } from "@/components/content/policy-page";
import { db } from "@/db";
import { storeSettings } from "@/db/schema";
import { formatPrice } from "@/lib/format";
import { calculateShippingPaise, FREE_SHIPPING_THRESHOLD_PAISE } from "@/lib/shipping";

export const metadata: Metadata = { title: "Shipping policy", alternates: { canonical: "/shipping-policy" } };

export default async function ShippingPolicyPage() {
  await connection();
  const [settings] = await db.select({
    standardShippingPaise: storeSettings.defaultShippingPaise,
    freeShippingThresholdPaise: storeSettings.freeShippingThresholdPaise,
  }).from(storeSettings).where(eq(storeSettings.id, "default"));
  const threshold = settings?.freeShippingThresholdPaise ?? FREE_SHIPPING_THRESHOLD_PAISE;
  const fee = calculateShippingPaise(0, settings);

  return (
    <PolicyPage
      path="/shipping-policy"
      title={<>Shipping <em>policy</em></>}
      intro="Commercial shipping hasn’t started yet. Here’s how to check delivery costs and follow an order once shipping begins."
      sections={[
        {
          title: "Shipping charges",
          body: <p>{fee > 0
            ? <>Standard shipping is <strong>{formatPrice(fee)}</strong> for orders below {formatPrice(threshold)}. Shipping is <strong>free</strong> when your item subtotal reaches {formatPrice(threshold)}.</>
            : "Standard shipping is free on all orders."} You’ll see the final charge at checkout before payment.</p>,
        },
        {
          title: "Delivery areas and timing",
          body: <p>Delivery areas and dispatch times haven’t been announced yet. <Link href="/contact">Contact us</Link> with your PIN code to ask about availability. Any delivery date shown is an estimate.</p>,
        },
        {
          title: "Tracking your parcel",
          body: <p>Open <Link href="/account/orders">My orders</Link> and select an order to see its latest status. Packed means your parcel is ready for dispatch. Shipped means it’s on its way.</p>,
        },
        {
          title: "Late, missing or damaged parcels",
          body: <p>If a parcel is late or marked delivered but hasn’t arrived, contact us with your order reference. For damaged items, keep the packaging and follow the <Link href="/returns-refunds">returns and refunds guide</Link>.</p>,
        },
      ]}
    >
      <section aria-labelledby="delivery-stages" className="mb-8 rounded-3xl border border-primary/15 bg-card py-2">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-7">
          <h2 id="delivery-stages" className="text-lg font-extrabold sm:text-2xl">How your order travels</h2>
          <Link href="/account/orders" className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-extrabold hover:bg-secondary">
            My orders <ArrowRight className="size-4" />
          </Link>
        </div>
        <OrderProgress overview />
      </section>
    </PolicyPage>
  );
}
