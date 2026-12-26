import type { Metadata } from "next";
import Image from "next/image";

import productShowcase from "../../../../public/brand-assets/product-showcase.png";
import { getSupportDetails } from "@/data/support";
import { ContentPage } from "@/components/content/content-page";

export const metadata: Metadata = {
  title: "Contact us",
  description: "Contact BROS MAKHANA for order and product support.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const { email, phone, dialNumber, hours, correspondence, instructions } = await getSupportDetails();
  const linkClassName = "break-words font-bold text-primary underline underline-offset-4 hover:text-primary/70";

  return (
    <ContentPage
      showcase={
        <Image
          src={productShowcase}
          alt="Five BROS MAKHANA flavours displayed together"
          sizes="(min-width: 982px) 864px, (min-width: 900px) 88vw, (min-width: 676px) 608px, 90vw"
          className="h-auto w-full"
        />
      }
      eyebrow="Contact"
      title="Let’s talk snacks."
      intro={email || phone || correspondence
        ? "Get in touch for help with products or orders."
        : "Our customer support contact details are not yet available."}
      sections={[
        ...(email ? [{
          title: "Email",
          content: <p><a className={linkClassName} href={`mailto:${email}`}>{email}</a></p>,
        }] : []),
        ...(phone || hours ? [{
          title: phone ? "Phone" : "Support hours",
          content: <>
            {phone && <p className="break-words">
              {dialNumber && /^\+?\d+$/.test(dialNumber)
                ? <a className={linkClassName} href={`tel:${dialNumber}`}>{phone}</a>
                : phone}
            </p>}
            {hours && <p className="whitespace-pre-line">{hours}</p>}
          </>,
        }] : []),
        ...(correspondence ? [{
          title: "Business correspondence",
          content: <address className="break-words whitespace-pre-line not-italic">{correspondence}</address>,
        }] : []),
        ...(instructions ? [{
          title: "When contacting us",
          content: <p className="whitespace-pre-line">{instructions}</p>,
        }] : []),
      ]}
    />
  );
}
