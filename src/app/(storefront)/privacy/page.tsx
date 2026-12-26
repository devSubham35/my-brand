import type { Metadata } from "next";
import Link from "next/link";

import { PolicyPage } from "@/components/content/policy-page";

export const metadata: Metadata = { title: "Privacy policy", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <PolicyPage
      path="/privacy"
      title={<>Privacy <em>policy</em></>}
      intro="This overview explains what information the BROS MAKHANA store uses when you shop, pay or contact us."
      sections={[
        {
          title: "Information you provide",
          body: <p>When you order, we use your name, email, phone number, delivery address and the items you select. If you contact support, we also use your message and any order details you share.</p>,
        },
        {
          title: "How we use it",
          body: <p>We use this information to manage your account, prepare orders, arrange delivery, check payments and respond to questions. Technical records help us investigate errors and prevent misuse.</p>,
        },
        {
          title: "Payments and service providers",
          body: <p>Razorpay handles payment credentials. The store keeps payment references and status information. Hosting, database and delivery providers may process information needed for their part of the service.</p>,
        },
        {
          title: "Storage and retention",
          body: <p>Your browser stores your bag and wishlist so you can return to them. We may need to keep order and payment records for accounting, refunds and dispute resolution.</p>,
        },
        {
          title: "Questions about your data",
          body: <p>To ask about your information or request a correction or deletion, <Link href="/contact">contact us</Link> from the email address linked to your account. Please leave out passwords, card details and one-time codes.</p>,
        },
      ]}
    />
  );
}
