import type { Metadata } from "next";

import { ContentPage, OwnerInput } from "@/components/content/content-page";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Contact BROS MAKHANA for order and product support.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <ContentPage
      illustration="/images/bros-bowl.webp"
      eyebrow="Contact"
      title="Let’s talk snacks."
      intro="Our verified customer-support details will appear here before the store opens for commercial orders."
      sections={[
        { title: "Email", content: <p><OwnerInput>support email address</OwnerInput></p> },
        { title: "Phone", content: <p><OwnerInput>support phone number and support hours</OwnerInput></p> },
        { title: "Business correspondence", content: <p><OwnerInput>legal business name and complete correspondence address</OwnerInput></p> },
        { title: "When contacting us", content: <p>For order support, include your order reference. Never send card details, passwords or one-time passwords.</p> },
      ]}
    />
  );
}
