import { BrandSections } from "@/components/sections/brand-sections";
import { SiteFooter } from "@/components/layout/site-footer";
import { FlavoursSection } from "@/components/sections/flavours-section";
import { LandingScrollExperience } from "@/components/sections/landing-scroll-experience";
import { PhaseOnePreview } from "@/components/sections/phase-one-preview";
import { TestimonialsSection } from "@/components/sections/testimonials-section";
import { getFeaturedProducts } from "@/data/products";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function Home() {
  const featuredProducts = await getFeaturedProducts();

  return (
    <LandingScrollExperience hero={<PhaseOnePreview />}>
      <FlavoursSection products={featuredProducts} />
      <BrandSections />
      <TestimonialsSection />
      <SiteFooter />
    </LandingScrollExperience>
  );
}
import type { Metadata } from "next";

