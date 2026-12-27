import { CircleCheck, Clock3, MessageCircleWarning, Star } from "lucide-react";
import Link from "next/link";
import { OrderReviewButton } from "@/components/account/review-editor";
import { ProductImage } from "@/components/products/product-image";
import { ReviewPhotos } from "@/components/products/review-photos";
import { getCustomerReviews } from "@/server/customer/account-service";
import { requireCustomerPage } from "@/server/customer/auth";

export const metadata = { title: "My reviews", robots: { index: false, follow: false } };

const reviewStatuses = {
  pending: { label: "Pending approval", icon: Clock3, tone: "bg-amber-100 text-amber-900" },
  published: { label: "Published", icon: CircleCheck, tone: "bg-emerald-100 text-emerald-900" },
  rejected: { label: "Changes requested", icon: MessageCircleWarning, tone: "bg-rose-100 text-rose-900" },
};

function ReviewStatus({ status }: { status: keyof typeof reviewStatuses }) {
  const { label, icon: Icon, tone } = reviewStatuses[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold ${tone}`}>
      <Icon size={14} aria-hidden="true" />{label}
    </span>
  );
}

export default async function ReviewsPage() {
  const customer = await requireCustomerPage("/account/reviews");
  const products = await getCustomerReviews(customer.authUserId);
  const unrated = products.filter(product => !product.reviewId);
  const submitted = products.filter(product => product.reviewId);

  return (
    <div className="space-y-4">
      <h1>My reviews</h1>
      {unrated.length > 0 && (
        <section className="grid items-center gap-2 rounded-xl bg-[#ffebce] px-4 py-3 lg:grid-cols-[auto_1fr] lg:gap-4" aria-labelledby="rate-purchases">
          <h2 id="rate-purchases" className="font-['Anton'] text-xl uppercase">How was the crunch?</h2>
          <ul className="divide-y divide-primary/15 lg:border-l lg:border-primary/15 lg:pl-4">
            {unrated.map(({ reference, imageId, updatedAt, ...item }) => (
              <li key={item.id} className="flex flex-wrap items-center gap-2.5 py-2 first:pt-0 last:pb-0">
                <ProductImage src={imageId ? `/api/product-images/${imageId}` : "/images/product-placeholder.svg"}
                  alt="" width={40} height={52} className="h-13 w-10 object-contain" />
                <div className="min-w-0 flex-[1_1_10rem]">
                  <h3 className="text-sm font-extrabold">{item.name}</h3>
                  <p className="mt-1 text-xs">Ordered {updatedAt.toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" })}</p>
                </div>
                <OrderReviewButton reference={reference} items={[item]} label="Write a review"
                  className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-bold text-white hover:bg-primary/90 sm:w-auto" />
              </li>
            ))}
          </ul>
        </section>
      )}
      {submitted.length > 0 && (
        <section aria-labelledby="submitted-reviews">
          <h2 id="submitted-reviews" className="mb-2 font-extrabold">Submitted reviews</h2>
          <div className="grid gap-3">
            {submitted.map(product => (
              <article key={product.id} className="min-w-0 space-y-2 rounded-xl border bg-card px-4 py-3">
                <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 sm:flex sm:flex-wrap">
                  <h3 className="text-sm font-extrabold">{product.name}</h3>
                  <div className="col-span-2 row-start-2 flex flex-wrap items-center gap-2.5">
                    <div role="img" aria-label={`${product.rating} out of 5 stars`} className="flex gap-0.5">
                      {[1, 2, 3, 4, 5].map(score => <Star key={score} size={15} aria-hidden="true"
                        className={score <= (product.rating ?? 0) ? "fill-amber-400 text-primary" : "text-primary/25"} />)}
                    </div>
                    {product.status && <ReviewStatus status={product.status} />}
                  </div>
                  <OrderReviewButton reference={product.reference} items={[product]}
                    className="col-start-2 row-start-1 ml-auto inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md border border-primary/20 bg-white px-3 text-xs font-bold shadow-xs transition-colors hover:border-orange-400 hover:bg-orange-50 focus-visible:outline-2 focus-visible:outline-offset-2" />
                </div>
                {product.comment && <p className="whitespace-pre-line break-words text-sm leading-5">{product.comment}</p>}
                {product.reviewId && <ReviewPhotos compact id={product.reviewId} count={product.photoCount} />}
                {product.reason && <p className="my-3 text-sm text-red-800">Moderator feedback · {product.reason}</p>}
              </article>
            ))}
          </div>
        </section>
      )}
      {!products.length && (
        <div className="rounded-xl bg-secondary/50 p-6">
          <p>Once your first order arrives, you can review each flavour here.</p>
          <Link href="/products" className="mt-3 inline-block font-bold underline">Browse flavours</Link>
        </div>
      )}
    </div>
  );
}
