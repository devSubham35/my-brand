import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { ProductCard } from "@/components/products/product-card";
import type { ProductCardData } from "@/data/products";

export function FlavoursSection({ products }: { products: ProductCardData[] }) {
  return (
    <section id="flavours" className="snack-width snack-section">
      <div className="snack-heading">
        <h2 className="snack-title">Pick your <em>crunch.</em></h2>
        <Link className="snack-link" href="/products">Shop all flavours <ArrowUpRight /></Link>
      </div>
      {products.length ? (
        <div className="snack-grid">
          {products.map((product) => (
            <div key={product.id} className="min-w-0" data-flavour>
              <ProductCard product={product} className="snack-product" />
            </div>
          ))}
        </div>
      ) : (
        <p>Fresh flavours are being packed. Check back shortly for the first drop.</p>
      )}
    </section>
  );
}
