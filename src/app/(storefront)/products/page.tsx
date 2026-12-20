import type { Metadata } from "next";
import Link from "next/link";
import { PackageOpen } from "lucide-react";

import { ProductCard } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import { getProducts } from "@/data/products";

export const metadata: Metadata = {
  title: "Shop Makhana",
  description: "Explore BROS MAKHANA products and current stock availability.",
  alternates: { canonical: "/products" },
};

export default async function ProductsPage() {
  const products = await getProducts();

  return (
    <>
      <section className="diagonal-lime relative overflow-hidden bg-accent px-5 py-12 text-primary sm:px-8 sm:py-14 lg:px-12">
        <div className="relative mx-auto max-w-7xl">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-primary/55">The flavour shelf</p>
          <h1 className="mt-4 max-w-4xl font-display text-6xl uppercase leading-[0.85] tracking-[-0.07em] sm:text-8xl">Choose your kind of loud.</h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-primary/70">Explore the current product range, pack sizes, prices and live stock availability.</p>
        </div>
      </section>

      <section className="bg-background px-5 py-12 sm:px-8 sm:py-14 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center justify-between border-b border-primary/10 pb-5">
            <h2 className="text-sm font-black uppercase tracking-[0.18em] text-primary">All flavours</h2>
            <p className="text-sm text-muted-foreground">{products.length} {products.length === 1 ? "product" : "products"}</p>
          </div>

          {products.length > 0 ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {products.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  priority={index < 4}
                />
              ))}
            </div>
          ) : (
            <div className="flex min-h-72 flex-col items-center justify-center rounded-[2rem] border border-dashed border-primary/20 text-center">
              <PackageOpen className="size-10 text-primary/40" />
              <h2 className="mt-5 text-2xl font-black text-primary">The shelf is being restocked.</h2>
              <p className="mt-2 text-sm text-muted-foreground">Our next batch will be here shortly.</p>
              <Button className="mt-6" asChild><Link href="/">Back home</Link></Button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
