import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Leaf } from "lucide-react";

import { ProductPurchase } from "@/components/products/product-purchase";
import { ProductGallery } from "@/components/products/product-gallery";
import { getProductBySlug } from "@/data/products";
import { formatPrice } from "@/lib/format";
import { getSiteUrl } from "@/lib/site-url";

type ProductPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  return product
    ? {
        title: product.name,
        description: product.description,
        alternates: { canonical: `/products/${product.slug}` },
        openGraph: {
          type: "website",
          title: `${product.name} Makhana`,
          description: product.description,
          images: [{ url: product.galleryImages[0]?.url ?? product.imageUrl, alt: `${product.name} makhana` }],
        },
      }
    : { title: "Product not found", robots: { index: false, follow: false } };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const nutritionRows = product.nutrition
    ? [
        ["Energy", `${product.nutrition.energyKcal} kcal`],
        ["Protein", `${product.nutrition.proteinGrams} g`],
        ["Carbohydrates", `${product.nutrition.carbohydratesGrams} g`],
        ["Fat", `${product.nutrition.fatGrams} g`],
        ["Dietary fibre", `${product.nutrition.fiberGrams} g`],
      ]
    : [];
  const productUrl = new URL(`/products/${product.slug}`, getSiteUrl()).toString();
  const savingsPaise = product.compareAtPricePaise !== null && product.compareAtPricePaise > product.pricePaise
    ? product.compareAtPricePaise - product.pricePaise
    : null;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.galleryImages.map((image) => new URL(image.url, getSiteUrl()).toString()),
    brand: { "@type": "Brand", name: "BROS MAKHANA" },
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "INR",
      price: (product.pricePaise / 100).toFixed(2),
      availability: product.stockQuantity > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
    },
  };

  return (
    <div className="bg-background px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <div className="mx-auto max-w-7xl">
        <Link href="/products" className="inline-flex items-center gap-2 text-sm font-bold text-primary/65 hover:text-primary"><ArrowLeft className="size-4" /> Back to all flavours</Link>

        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] lg:items-start lg:justify-center lg:gap-10">
          <ProductGallery images={product.galleryImages} productName={product.name} />

          <div className="lg:sticky lg:top-28">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.18em] text-primary/55"><Leaf className="size-4 text-accent" /> Makhana · {product.packSizeGrams} g</div>
            <h1 className="mt-4 max-w-3xl font-display text-5xl uppercase leading-[0.9] tracking-[-0.06em] text-primary sm:text-6xl">{product.name}</h1>
            <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
              <p className="text-3xl font-black tracking-tight text-primary">{formatPrice(product.pricePaise)}</p>
              {savingsPaise !== null && product.compareAtPricePaise !== null && (
                <>
                  <del className="text-base font-semibold text-muted-foreground/80">{formatPrice(product.compareAtPricePaise)}</del>
                  <span className="rounded-md bg-accent/15 px-2 py-1 text-xs font-black text-primary">Save {formatPrice(savingsPaise)}</span>
                </>
              )}
            </div>
            <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">{product.description}</p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-md bg-primary/[0.05] px-3 py-2 text-sm font-bold text-primary">
              <CheckCircle2 className={`size-4 ${product.stockQuantity > 0 ? "text-accent" : "text-muted-foreground"}`} />
              {product.stockQuantity > 0 ? `${product.stockQuantity} packs ready to ship` : "Back soon"}
            </div>
            <div className="mt-6 border-t border-primary/10 pt-6"><ProductPurchase product={{ id: product.id, slug: product.slug, name: product.name, description: product.description, imageUrl: product.galleryImages[0]?.url ?? product.imageUrl, pricePaise: product.pricePaise, packSizeGrams: product.packSizeGrams, stockQuantity: product.stockQuantity }} /></div>

            <div className="mt-10 grid gap-8 border-t border-primary/10 pt-8 sm:grid-cols-2">
              <div>
                <h2 className="text-xs font-black uppercase tracking-[0.18em] text-primary">Ingredients</h2>
                <p className="mt-4 text-sm leading-7 text-muted-foreground">{product.ingredients.join(", ")}</p>
              </div>
              {product.nutrition && (
                <div>
                  <h2 className="text-xs font-black uppercase tracking-[0.18em] text-primary">Nutrition per {product.nutrition.servingSizeGrams} g</h2>
                  <dl className="mt-4 divide-y divide-primary/10 text-sm">
                    {nutritionRows.map(([label, value]) => <div key={label} className="flex justify-between py-2"><dt className="text-muted-foreground">{label}</dt><dd className="font-bold text-primary">{value}</dd></div>)}
                  </dl>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
