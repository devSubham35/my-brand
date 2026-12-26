import type { Metadata } from "next";
import Link from "next/link";

import { PolicyPage } from "@/components/content/policy-page";

export const metadata: Metadata = { title: "Terms & conditions", alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return (
    <PolicyPage
      path="/terms"
      title={<>Terms <em>&amp; conditions</em></>}
      intro="These terms cover browsing BROS MAKHANA, placing an order and getting help with a purchase. They’re under review ahead of commercial launch."
      sections={[
        {
          title: "Products and pricing",
          body: <p>Check the flavour, pack size, quantity and price before paying. Product images are illustrative. Refer to the pack for ingredients, allergens and nutrition information.</p>,
        },
        {
          title: "Orders and payment",
          body: <p>Review your delivery address and the full total at checkout. Razorpay processes payments. An order is accepted when the store confirms it. If a payment goes through without confirmation, contact us with the payment reference.</p>,
        },
        {
          title: "Availability",
          body: <p>Stock can change. An order may be declined or cancelled if we can’t confirm payment, fulfil the items or deliver to the address provided.</p>,
        },
        {
          title: "Delivery and refunds",
          body: <p>See our <Link href="/shipping-policy">shipping policy</Link> for delivery stages and charges. For cancellations, incorrect items or damaged packs, visit <Link href="/returns-refunds">returns and refunds</Link>.</p>,
        },
        {
          title: "Using your account",
          body: <p>Keep your sign-in details private. Do not submit fraudulent orders, access someone else’s account or interfere with the store. Our <Link href="/privacy">privacy policy</Link> explains how we use your information.</p>,
        },
      ]}
    />
  );
}
