import Link from "next/link";
import { ReviewPhotos } from "@/components/products/review-photos";
import { BadgeCheck, Star } from "lucide-react";
import type { getProductReviews } from "@/server/customer/product-reviews";

export function ProductReviews({ reviews, slug }: { reviews: Awaited<ReturnType<typeof getProductReviews>>; slug: string }) {
  const pageHref = (page: number) => `/products/${slug}?reviewsPage=${page}#customer-reviews-title`;
  return <section aria-labelledby="customer-reviews-title" className="mt-16 border-t border-primary/20 pt-8">
    <div className="flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-primary px-6 py-7 text-white sm:px-9">
      <div><p className="text-xs font-bold uppercase tracking-widest text-white/75">Verified customer reviews</p>
        <h2 id="customer-reviews-title" className="mt-2 scroll-mt-28 font-display text-4xl uppercase sm:text-6xl">The crunch report</h2>
      </div>
      {reviews.count > 0 && <div className="-rotate-3 rounded-2xl bg-lime-300 px-5 py-3 text-center text-primary">
        <div className="flex items-center gap-2 font-display text-3xl"><Star className="fill-current" />{reviews.average}/5</div>
        <p className="text-xs font-black">{reviews.count} {reviews.count === 1 ? "review" : "reviews"}</p>
      </div>}
    </div>
    {reviews.count === 0 ? <div className="mt-4 rounded-3xl border border-dashed border-primary/30 p-6">
      <h3 className="font-display text-2xl uppercase text-primary">First bite, first review?</h3>
      <p className="mt-1 text-sm text-muted-foreground">No reviews yet. Once your pack arrives, rate it from <Link className="font-bold underline" href="/account/orders">your orders</Link>.</p>
    </div> : <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {reviews.rows.map(review => <article key={review.id} className="flex min-w-0 flex-col rounded-3xl border border-primary/15 bg-card p-5 shadow-sm">
        <div aria-label={`${review.rating} out of 5 stars`} role="img" className="flex gap-1">
          {[1,2,3,4,5].map(n => <Star key={n} aria-hidden="true" className={n <= review.rating ? "size-5 fill-amber-400 text-primary" : "size-5 text-primary/25"} />)}
        </div>
        {review.comment && <p className="mt-4 whitespace-pre-line break-words leading-relaxed">{review.comment}</p>}
        <ReviewPhotos id={review.id} count={review.photo_count} />
        <footer className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-5">
          <strong className="break-all text-sm">{review.name}</strong>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary"><BadgeCheck size={16} />Verified purchase</span>
        </footer>
      </article>)}
    </div>}
    {reviews.pages > 1 && <nav aria-label="Review pages" className="mt-5 flex justify-center gap-4 text-sm font-bold">
      {reviews.page > 1 && <Link href={pageHref(reviews.page - 1)}>Previous</Link>}
      <span>{reviews.page} / {reviews.pages}</span>
      {reviews.page < reviews.pages && <Link href={pageHref(reviews.page + 1)}>Next</Link>}
    </nav>}
  </section>;
}
