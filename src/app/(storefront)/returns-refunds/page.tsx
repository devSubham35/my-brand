import type { Metadata } from "next";
import Link from "next/link";

import { PolicyPage } from "@/components/content/policy-page";

export const metadata: Metadata = { title: "Returns & refunds", alternates: { canonical: "/returns-refunds" } };

export default function ReturnsRefundsPage() {
  return (
    <PolicyPage
      path="/returns-refunds"
      title={<>Returns <em>&amp; refunds</em></>}
      intro="Received the wrong flavour or a damaged pack? Here’s what to share so we can look into your order."
      sections={[
        {
          title: "Check the parcel",
          body: <p>Keep the packaging and take clear photos of the parcel, the affected pack and its batch details. Note which flavour and how many packs were affected.</p>,
        },
        {
          title: "Send a request",
          body: <p>Find your order reference in <Link href="/account/orders">My orders</Link>. Use the details on our <Link href="/contact">contact page</Link> to send the reference, a short description and any photos.</p>,
        },
        {
          title: "Returns and replacements",
          body: <p>Please contact us before sending food products back. Return eligibility, reporting windows and replacement options haven’t been finalised yet.</p>,
        },
        {
          title: "Refunds",
          body: <p>Ask support to confirm the amount, payment method and expected timing for any approved refund. Keep your payment reference handy.</p>,
        },
        {
          title: "Cancellations",
          body: <p>If you need to cancel, contact us as soon as possible. Include the current <Link href="/shipping-policy">shipping stage</Link> so we can check what’s possible.</p>,
        },
      ]}
    />
  );
}
