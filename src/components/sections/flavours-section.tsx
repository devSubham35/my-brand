import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { ProductCard } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import type { ProductCardData } from "@/data/products";

export function FlavoursSection({ products }: { products: ProductCardData[] }) {
  return (
    <div data-scroll-group="flavours" id="flavours" className="scroll-mt-24 bg-background px-4 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-7 md:flex-row md:items-end">
          <div>
            <p data-scroll-reveal="copy" className="text-xs font-black uppercase tracking-[0.22em] text-primary/55">Pick your crunch</p>
            <h2 data-scroll-reveal="heading" className="mt-3 max-w-3xl font-display text-[clamp(2.8rem,9vw,5rem)] leading-[0.88] uppercase tracking-[-0.06em] text-primary">Flavours that refuse to whisper.</h2>
          </div>
          <Button data-scroll-reveal="button" variant="outline" asChild><Link href="/products">Shop all flavours <ArrowRight className="size-4" /></Link></Button>
        </div>
        {products.length > 0 ? (
          <div data-scroll-cards className="mx-auto mt-10 grid max-w-7xl gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product, index) => <ProductCard key={product.id} product={product} priority={index === 0} />)}
          </div>
        ) : (
          <div data-scroll-reveal="copy" className="mt-8 rounded-[2rem] border border-dashed border-primary/20 p-8 text-center">
            <p className="text-xl font-black text-primary">Fresh flavours are being packed.</p>
            <p className="mt-2 text-sm text-muted-foreground">Check back shortly for the first drop.</p>
          </div>
        )}
      </div>
    </div>
  );
}
