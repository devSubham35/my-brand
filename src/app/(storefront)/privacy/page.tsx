import type { Metadata } from "next";

import { ContentPage, OwnerInput } from "@/components/content/content-page";

export const metadata: Metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <ContentPage
      eyebrow="Legal"
      title="Privacy policy"
      intro="This policy describes the data used to operate the BROS MAKHANA store. It must be reviewed against the final analytics, marketing and support tools before launch."
      sections={[
        { title: "Who controls your information", content: <p><OwnerInput>legal entity name, registered address and privacy contact</OwnerInput></p> },
        { title: "Information we process", content: <p>Checkout and support may require contact details, delivery address, order details and technical security data. Payment credentials are entered with the payment provider; the store retains provider references and payment status rather than full card details.</p> },
        { title: "Why we use it", content: <p>To fulfil orders, process and reconcile payments, provide support, prevent abuse, maintain records and meet applicable legal obligations. <OwnerInput>approved marketing-consent process, if marketing is enabled</OwnerInput></p> },
        { title: "Service providers", content: <p>Operational data may be processed by hosting, database, image, payment and delivery providers as needed to run the store. <OwnerInput>final provider list and delivery partner</OwnerInput></p> },
        { title: "Retention and rights", content: <p><OwnerInput>approved retention schedule and process for privacy requests</OwnerInput>. Some records may need to be retained to meet tax, accounting, fraud-prevention or legal obligations.</p> },
        { title: "Security and updates", content: <p>Reasonable safeguards are used, but no online service can promise absolute security. Material policy updates should be dated and published here.</p> },
      ]}
    />
  );
}
