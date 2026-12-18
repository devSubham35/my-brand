import { BrandSections } from "@/components/sections/brand-sections";
import { FlavoursSection } from "@/components/sections/flavours-section";
import { PhaseOnePreview } from "@/components/sections/phase-one-preview";
import { TestimonialsSection } from "@/components/sections/testimonials-section";
import { getFeaturedProducts } from "@/data/products";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function Home() {
  const featuredProducts = await getFeaturedProducts();

  return (
    <>
      <PhaseOnePreview />
      <FlavoursSection products={featuredProducts} />
      <BrandSections />
      <TestimonialsSection />
    </>
  );
}
import type { Metadata } from "next";

