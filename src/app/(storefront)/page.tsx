import type { Metadata } from "next";
import { connection } from "next/server";

import { BrandSections } from "@/components/sections/brand-sections";
import { FlavoursSection } from "@/components/sections/flavours-section";
import { HomeMotion } from "@/components/sections/home-motion";
import { SnackHero } from "@/components/sections/snack-hero";
import { TestimonialsSection } from "@/components/sections/testimonials-section";
import { getProducts } from "@/data/products";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function Home() {
  await connection();
  const products = await getProducts();

  return (
    <HomeMotion>
      <SnackHero products={products} />
      <FlavoursSection products={products} />
      <BrandSections />
      <TestimonialsSection />
    </HomeMotion>
  );
}

