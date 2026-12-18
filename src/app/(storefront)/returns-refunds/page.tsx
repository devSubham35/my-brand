import type { Metadata } from "next";

import { ContentPage, OwnerInput } from "@/components/content/content-page";

export const metadata: Metadata = { title: "Return and refund policy", alternates: { canonical: "/returns-refunds" } };

export default function ReturnsRefundsPage() {
  return (
    <ContentPage
      eyebrow="Customer policy"
      title="Returns & refunds"
      intro="This draft avoids promising an outcome until the owner approves the final food-product return and refund rules."
      sections={[
        { title: "Eligibility", content: <p><OwnerInput>approved eligibility rules for incorrect, damaged, tampered or defective food products</OwnerInput></p> },
        { title: "How to raise a request", content: <p>Provide the order reference, issue description and requested evidence through <OwnerInput>verified support channel</OwnerInput> within <OwnerInput>approved reporting window</OwnerInput>.</p> },
        { title: "Assessment", content: <p>Requests will be assessed against the approved policy and applicable consumer law. No refund, replacement or timeline is guaranteed by this draft.</p> },
        { title: "Approved refunds", content: <p><OwnerInput>refund method, processing timeline and bank-settlement caveat</OwnerInput></p> },
        { title: "Cancellations", content: <p><OwnerInput>cancellation eligibility before dispatch and any applicable conditions</OwnerInput></p> },
      ]}
    />
  );
}
