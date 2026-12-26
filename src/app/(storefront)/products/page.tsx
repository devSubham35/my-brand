import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Asterisk, PackageOpen } from "lucide-react";

import { ProductCard } from "@/components/products/product-card";
import { Button } from "@/components/ui/button";
import { getProducts } from "@/data/products";

export const metadata: Metadata = {
  title: "Shop Makhana",
  description: "Explore BROS MAKHANA products and current stock availability.",
  alternates: { canonical: "/products" },
};

export default async function ProductsPage() {
  await connection();
  const products = await getProducts();

  return (
    <div className="store-page snack-width shelf">
      <section className="shelf-intro">
        <div>
          <p className="snack-eyebrow"><Asterisk />The flavour shelf</p>
          <h1 className="snack-title">Choose your<br /><em>kind of loud.</em></h1>
          <p className="mt-5 max-w-md leading-7">Explore the current product range, pack sizes, prices and live stock availability.</p>
        </div>
        <Image
          className="shelf-packs"
          src="/brand-assets/three-flavour-mockup.png"
          alt="Bros Makhana Peri Peri, Pudina Masala and Cheese Bomb packs"
          width={1659}
          height={948}
          sizes="(max-width: 760px) 100vw, (max-width: 1440px) 54vw, 744px"
          preload
          fetchPriority="high"
        />
      </section>

      <section>
        <div className="flex items-center justify-between border-y border-primary/25 py-4">
          <h2 className="text-sm font-black uppercase tracking-[0.18em] text-primary">All flavours</h2>
          <p className="rounded-full bg-secondary px-4 py-1 text-sm font-bold">{products.length} {products.length === 1 ? "product" : "products"}</p>
        </div>

        {products.length > 0 ? (
          <div className="snack-grid mt-8">
            {products.map((product, index) => (
              <ProductCard
                className="snack-product"
                key={product.id}
                product={product}
                priority={index === 0}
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
      </section>
    </div>
  );
}
