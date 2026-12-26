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

type ProductPageProps = { params: Promise<{ slug: string }> };

const preview = process.env.NODE_ENV === "development";
const staticReviews = [
  {
    name: "Aarav K.",
    initials: "AK",
    title: "Fresh, crisp and full of flavour",
    body: "The seasoning is nicely balanced and every bite stays crunchy. It has become my evening snack with tea.",
  },
  {
    name: "Meera S.",
    initials: "MS",
    title: "A genuinely satisfying snack",
    body: "Light enough for everyday snacking, but still packed with flavour. The resealable pack is useful too.",
  },
  {
    name: "Rohan P.",
    initials: "RP",
    title: "Already ordering another pack",
    body: "Great crunch, clean taste and just the right amount of masala. Everyone at home finished it quickly.",
  },
] as const;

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
          images: [{ url: product.galleryImages[0]?.url ?? product.imageUrl, alt: product.name }],
        },
      }
    : { title: "Product not found", robots: { index: false, follow: false } };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const example = preview ? productExamples[slug] : undefined;
  const sampleIngredients = product.ingredients.length ? undefined : example?.ingredients;
  const ingredients = product.ingredients.length ? product.ingredients : sampleIngredients;
  const nutrition = product.nutrition ?? example?.nutrition;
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
          <ProductGallery images={product.galleryImages} productName={product.name} />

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
            {preview && (
              <a href="#customer-reviews-title" className="mt-2.5 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <Star className="size-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                Reviews ({staticReviews.length})
              </a>
            )}
            <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">{product.description}</p>
            <div className="purchase mt-6"><ProductPurchase product={{ id: product.id, slug: product.slug, name: product.name, description: product.description, imageUrl: product.galleryImages[0]?.url ?? product.imageUrl, pricePaise: product.pricePaise, compareAtPricePaise: product.compareAtPricePaise, packSizeGrams: product.packSizeGrams, stockQuantity: product.stockQuantity }} /></div>

            <div className="mt-8 grid gap-6 border-t border-primary/25 pt-6 sm:grid-cols-2">
              <div>
                <h2 className="text-xs font-black uppercase tracking-[0.18em] text-primary">Ingredients</h2>
                <p className="mt-4 text-sm leading-7 text-muted-foreground">{ingredients?.join(", ") ?? "See the pack for the full ingredient list."}</p>
              </div>
              {nutrition ? (
                <div>
                  <h2 className="text-xs font-black uppercase tracking-[0.18em] text-primary">Nutrition per {nutrition.servingSizeGrams} g</h2>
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
              {(sampleIngredients || (!product.nutrition && nutrition)) && (
                <p className="text-sm font-semibold text-muted-foreground sm:col-span-2">
                  Preview only. Check the pack for ingredients, allergens and nutrition.
                </p>
              )}
            </div>
          </div>
        </div>

        {preview && <section className="mt-16 border-t border-primary/25 pt-12" aria-labelledby="customer-reviews-title">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-primary/55">Customer reviews</p>
              <h2 id="customer-reviews-title" className="snack-title mt-3 scroll-mt-32">
                Crunch <em>approved.</em>
              </h2>
              <p className="mt-3 text-sm text-muted-foreground">These reviews are fictional and shown for preview only.</p>
            </div>

          </div>

          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {staticReviews.map((review) => (
              <article key={review.name} className="rounded-3xl border border-primary/15 bg-card p-6">
                <div className="flex gap-0.5" aria-hidden="true">
                  {Array.from({ length: 5 }, (_, index) => <Star key={index} className="size-3.5 fill-amber-400 text-amber-500" />)}
                </div>
                <h3 className="mt-4 text-base font-black text-primary">{review.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{review.body}</p>
                <div className="mt-5 flex items-center gap-3 border-t border-primary/10 pt-4">
                  <span className="grid size-9 place-items-center rounded-full bg-secondary text-xs font-black text-primary">{review.initials}</span>
                  <div>
                    <p className="text-sm font-black text-primary">{review.name}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>}
      </div>
    </div>
  );
}
