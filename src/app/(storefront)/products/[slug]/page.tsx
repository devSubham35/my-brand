import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Leaf, Star } from "lucide-react";

import { ProductPurchase } from "@/components/products/product-purchase";
import { ProductGallery } from "@/components/products/product-gallery";
import { productExamples } from "@/data/product-examples";
import { getProductBySlug } from "@/data/products";
import { formatPrice } from "@/lib/format";
import { getSiteUrl } from "@/lib/site-url";

import { ProductReviews } from "@/components/products/product-reviews";
import { getProductReviews } from "@/server/customer/product-reviews";
import { listPage } from "@/lib/admin-list";

type ProductPageProps = { params: Promise<{ slug: string }>; searchParams: Promise<{ reviewsPage?: string }> };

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
          title: product.name,
          description: product.description,
          images: [{ url: product.imageUrl, alt: product.name }],
        },
      }
    : { title: "Product not found", robots: { index: false, follow: false } };
}

export default async function ProductPage({ params, searchParams }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const reviews = await getProductReviews(product, listPage((await searchParams).reviewsPage));
  const sampleNutrition = process.env.NODE_ENV === "development" && !product.nutrition
    ? productExamples[slug]?.nutrition : undefined;
  const nutrition = product.nutrition ?? sampleNutrition;
  const showSampleIngredients = product.sampleIngredients && process.env.NODE_ENV === "development";
  const ingredients = !product.sampleIngredients || showSampleIngredients ? product.ingredients : [];
  const benefits = product.benefits.split("\n").map(line => line.trim()).filter(Boolean);
  const nutritionRows = nutrition
    ? [
        ["Energy", `${nutrition.energyKcal} kcal`],
        ["Protein", `${nutrition.proteinGrams} g`],
        ["Carbohydrates", `${nutrition.carbohydratesGrams} g`],
        ["Fat", `${nutrition.fatGrams} g`],
        ["Dietary fibre", `${nutrition.fiberGrams} g`],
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
    <div className="store-page snack-width product-detail">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <div className="mx-auto max-w-7xl">
        <Link href="/products" className="inline-flex items-center gap-2 text-sm font-bold text-primary/65 hover:text-primary"><ArrowLeft className="size-4" /> Back to all flavours</Link>

        <div className="product-spread">
          <ProductGallery key={product.imageUrl} displayUrl={product.imageUrl} images={product.galleryImages} productName={product.name} />

          <div className="min-w-0">
            <div className="pack-label"><Leaf className="size-4" /> Makhana · {product.packSizeGrams} g</div>
            <h1 className="snack-title mt-5">{product.name}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
              <p className="text-3xl font-black tracking-tight text-primary">{formatPrice(product.pricePaise)}</p>
              {savingsPaise !== null && product.compareAtPricePaise !== null && (
                <>
                  <del className="text-base font-semibold text-muted-foreground/80">{formatPrice(product.compareAtPricePaise)}</del>
                  <span className="rounded-md bg-accent/15 px-2 py-1 text-xs font-black text-primary">Save {formatPrice(savingsPaise)}</span>
                </>
              )}
            </div>
              <a href="#customer-reviews-title" className="mt-2.5 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <Star className="size-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                {reviews.count ? `${reviews.average}/5 · ${reviews.count} ${reviews.count === 1 ? "review" : "reviews"}` : "No reviews yet"}
              </a>
            <p className="mt-4 max-w-2xl whitespace-pre-line text-base leading-7 text-muted-foreground">{product.description}</p>
            <div className="purchase mt-6"><ProductPurchase product={{ id: product.id, slug: product.slug, name: product.name, description: product.description, imageUrl: product.imageUrl, pricePaise: product.pricePaise, compareAtPricePaise: product.compareAtPricePaise, packSizeGrams: product.packSizeGrams, stockQuantity: product.stockQuantity }} /></div>

            <div className="mt-8 grid gap-6 border-t border-primary/25 pt-6 sm:grid-cols-2">
              <div>
                <h2 className="text-xs font-black uppercase tracking-[0.18em] text-primary">Ingredients</h2>
                {showSampleIngredients && <p className="mt-3 text-xs font-bold text-muted-foreground">Development sample recipe</p>}
                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  {ingredients.join(", ") || "See the pack for the full ingredient list."}
                </p>
                {benefits.length > 0 && (
                  <section className="mt-5" aria-labelledby="makhana-benefits">
                    <h2 id="makhana-benefits" className="text-xs font-black uppercase tracking-[0.18em] text-primary">Benefits of makhana</h2>
                    <ul className="mt-3 list-disc space-y-1 pl-4 text-sm leading-6 text-muted-foreground">
                      {benefits.map((point, index) => <li key={index}>{point}</li>)}
                    </ul>
                  </section>
                )}
              </div>
              {nutrition ? (
                <div>
                  <h2 className="text-xs font-black uppercase tracking-[0.18em] text-primary">Nutrition per {nutrition.servingSizeGrams} g</h2>
                  {sampleNutrition && <p className="mt-3 text-xs font-bold text-muted-foreground">Development sample values</p>}
                  <dl className="mt-4 divide-y divide-primary/10 text-sm">
                    {nutritionRows.map(([label, value]) => <div key={label} className="flex justify-between py-2"><dt className="text-muted-foreground">{label}</dt><dd className="font-bold text-primary">{value}</dd></div>)}
                  </dl>
                </div>
              ) : (
                <div>
                  <h2 className="text-xs font-black uppercase tracking-[0.18em] text-primary">Nutrition</h2>
                  <p className="mt-4 text-sm leading-7 text-muted-foreground">See the nutrition panel on the pack for serving sizes and values.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <ProductReviews reviews={reviews} slug={product.slug} />
      </div>
    </div>
  );
}
