import type { Metadata } from "next";

import { ContentPage, OwnerInput } from "@/components/content/content-page";

export const metadata: Metadata = { title: "Shipping policy", alternates: { canonical: "/shipping-policy" } };

export default function ShippingPolicyPage() {
  return (
    <ContentPage
      eyebrow="Customer policy"
      title="Shipping policy"
      intro={<>Last reviewed: 17 December 2026. Commercial shipping is not active until the missing owner details below are approved.</>}
      sections={[
        { title: "Where we deliver", content: <p><OwnerInput>serviceable regions and excluded PIN codes</OwnerInput></p> },
        { title: "Order processing", content: <p><OwnerInput>dispatch days, cut-off time and processing timeline</OwnerInput></p> },
        { title: "Shipping charges", content: <p>Charges, if applicable, are calculated and shown at checkout before payment. <OwnerInput>approved shipping-charge policy and free-shipping threshold</OwnerInput></p> },
        { title: "Delivery estimates", content: <p><OwnerInput>carrier-backed delivery estimates by region</OwnerInput>. Any displayed estimate should be treated as an estimate rather than a guarantee unless the owner formally approves otherwise.</p> },
        { title: "Delays or damaged parcels", content: <p>Contact support with the order reference and relevant evidence. <OwnerInput>support channel, reporting window and resolution process</OwnerInput></p> },
      ]}
    />
  );
}
