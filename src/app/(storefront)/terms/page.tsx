import type { Metadata } from "next";

import { ContentPage, OwnerInput } from "@/components/content/content-page";

export const metadata: Metadata = { title: "Terms and conditions", alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return (
    <ContentPage
      eyebrow="Legal"
      title="Terms & conditions"
      intro="These draft terms must be reviewed and approved by the business owner before commercial launch."
      sections={[
        { title: "Business identity", content: <p>The store is operated by <OwnerInput>legal entity name, constitution and registered address</OwnerInput>.</p> },
        { title: "Products and information", content: <p>Product availability may change. Verified pack information and the price payable will be shown before purchase. Images are illustrative and should not replace mandatory label information.</p> },
        { title: "Orders and payment", content: <p>An order is accepted only when confirmed by the store. Payment is processed by Razorpay under its applicable terms. The store may reject or cancel an order where payment, inventory, address or fraud checks fail, subject to applicable law.</p> },
        { title: "Shipping, cancellations and refunds", content: <p>The published Shipping Policy and Return and Refund Policy form part of these terms once their owner-input placeholders are approved.</p> },
        { title: "Acceptable use", content: <p>Do not misuse the website, attempt unauthorised access, submit fraudulent orders or interfere with store operation.</p> },
        { title: "Liability and governing terms", content: <p><OwnerInput>lawyer-approved liability wording, governing law, jurisdiction and grievance contact</OwnerInput></p> },
      ]}
    />
  );
}
