import type { Metadata } from "next";

import { BrandSections } from "@/components/sections/brand-sections";
import { FlavoursSection } from "@/components/sections/flavours-section";
import { HomeMotion } from "@/components/sections/home-motion";
import { SnackHero } from "@/components/sections/snack-hero";
import { TestimonialsSection } from "@/components/sections/testimonials-section";
import { getFeaturedProducts } from "@/data/products";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function Home() {
  const featuredProducts = await getFeaturedProducts();

  return (
    <HomeMotion>
      <SnackHero products={featuredProducts} />
      <FlavoursSection products={featuredProducts} />
      <BrandSections />
      <TestimonialsSection />
    </HomeMotion>
  );
}

