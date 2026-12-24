import type { Metadata } from "next";
import Image from "next/image";

import { ContentPage } from "@/components/content/content-page";

export const metadata: Metadata = {
  title: "About us",
  description: "Meet BROS MAKHANA and the idea behind SNACK LIKE A BRO.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <ContentPage
      illustration="/images/bros-seasoning.webp"
      eyebrow="About BROS MAKHANA"
      title="A bolder kind of snack break."
      intro={<>BROS MAKHANA is a modern Indian snack brand built around one simple invitation: <strong>SNACK LIKE A BRO.</strong></>}
      sections={[
        {
          title: "What we stand for",
          content: <p>Bold flavour, direct communication and a snack experience with personality. We are preparing Pudina Makhana as our first product and will publish its verified ingredients, nutrition and pack information before commercial sale.</p>,
        },
        {
          title: "Our visual identity",
          content: <><p>Lime brings the energy. Forest green brings the confidence. Off-white keeps the product and information easy to read.</p><Image src="/brand/bros-makhana-horizontal.webp" alt="BROS MAKHANA — SNACK LIKE A BRO." width={1200} height={400} className="mt-6 h-auto w-full max-w-xl rounded-2xl bg-primary p-5" /></>,
        },
        {
          title: "Launch promise",
          content: <p>We will not publish unverified food, regulatory or delivery claims. Product and business information that still needs owner approval is clearly marked throughout the launch checklist.</p>,
        },
      ]}
    />
  );
}
