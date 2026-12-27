"use client";

import Image from "next/image";
import { Check, ChevronRight, Star, X } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { ReviewPhotos } from "@/components/products/review-photos";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { moderateReview } from "@/app/admin/review-actions";

export type Review = {
  id: string; rating: number; comment: string; name: string; product: string;
  revision: number; rejection_reason: string | null; photo_count: number; updated_at: Date;
};

function ModerationActions({ review }: { review: Review }) {
  const action = moderateReview.bind(null, review.id, review.revision);
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-t px-5 py-4 [&>form]:flex-1 [&>form>button]:w-full">
      <form action={action}>
        <Button name="decision" value="published" className="h-10 px-4">
          <Check size={16} aria-hidden /> Publish
        </Button>
      </form>
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline" className="h-10 border border-rose-200 px-4 text-rose-800 hover:border-rose-300 hover:bg-rose-50">
            <X size={16} aria-hidden /> Reject
          </Button>
        </DialogTrigger>
        <DialogContent className="rounded-xl bg-white sm:max-w-md">
          <DialogTitle className="pr-6 text-xl font-bold">Reject review?</DialogTitle>
          <DialogDescription>{review.name} will see your feedback on their review of {review.product}.</DialogDescription>
          <form action={action} className="space-y-4">
            <label className="block text-sm font-bold">Reason for rejection
              <textarea name="reason" maxLength={240} required placeholder="Explain what needs to change"
                className="mt-2 block min-h-24 w-full rounded-lg border p-3 font-normal" />
            </label>
            <div className="flex justify-end gap-2">
              <DialogClose asChild><Button type="button" variant="ghost" size="sm">Cancel</Button></DialogClose>
              <Button name="decision" value="rejected" size="sm" className="bg-rose-700 text-white hover:bg-rose-800">Reject review</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Stars({ rating }: { rating: number }) {
  return <span role="img" aria-label={`${rating} out of 5 stars`} className="flex shrink-0 gap-0.5">
    {[1, 2, 3, 4, 5].map(score => <Star key={score} size={16} aria-hidden
      className={score <= rating ? "fill-amber-400 text-amber-600" : "text-stone-300"} />)}
  </span>;
}

function ReviewDate({ date }: { date: Date }) {
  return <time className="shrink-0 text-xs text-muted-foreground" dateTime={date.toISOString()}>
    {date.toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" })}
  </time>;
}

export function ReviewInbox({ reviews, status, children, pagination }: {
  reviews: Review[];
  status: "pending" | "published" | "rejected";
  children: ReactNode;
  pagination: ReactNode;
}) {
  const [selected, setSelected] = useState<string>();
  const preview = useRef<HTMLElement>(null);
  const current = reviews.find(review => review.id === selected) ?? reviews[0];
  return (
    <div className="@container min-w-0">
      <div className={`grid gap-5 @4xl:h-[calc(100dvh-11rem)] @4xl:min-h-80 @4xl:grid-rows-[minmax(0,1fr)] lg:@4xl:h-[calc(100dvh-8rem)] ${current ? "@4xl:grid-cols-[minmax(0,3fr)_minmax(21rem,2fr)]" : ""}`}>
        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="@container shrink-0">{children}</div>
          <div
            role="region"
            aria-label="Review list"
            tabIndex={reviews.length ? 0 : -1}
            data-lenis-prevent
            className="admin-review-list min-h-0 max-h-[45dvh] divide-y overflow-x-hidden overflow-y-auto overscroll-y-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-orange-600 @4xl:max-h-none @4xl:flex-1"
          >
            {reviews.map(review => (
              <button key={review.id} type="button" aria-pressed={current.id === review.id}
                aria-controls="review-preview"
                onClick={event => {
                  setSelected(review.id);
                  const panel = preview.current;
                  if (panel && panel.getBoundingClientRect().left < event.currentTarget.getBoundingClientRect().right) {
                    panel.scrollIntoView({ block: "start" });
                  }
                }}
                className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-4 pl-5 text-left hover:bg-stone-50 focus-visible:outline-2 focus-visible:-outline-offset-2 aria-pressed:bg-orange-50">
                <span className="grid min-w-0 gap-2">
                  <span className="flex flex-wrap items-center justify-between gap-2">
                    <span className="truncate font-bold">{review.product}</span>
                    <Stars rating={review.rating} />
                  </span>
                  <span className="flex items-center gap-2 text-sm">
                    <span className="truncate font-semibold">{review.name}</span>
                    <ReviewDate date={review.updated_at} />
                  </span>
                  <span className="truncate text-sm text-muted-foreground">
                    {review.comment || (review.photo_count ? "Photo review" : "Rating only")}
                  </span>
                  {review.photo_count > 0 && <span className="flex gap-2">
                    {Array.from({ length: review.photo_count }, (_, i) => (
                      <Image key={i} unoptimized width={44} height={44} alt="" className="size-11 rounded-md object-cover"
                        src={`/api/review-photos/${review.id}?index=${i + 1}`} />
                    ))}
                  </span>}
                </span>
                <ChevronRight aria-hidden size={18} className={current.id === review.id ? "text-orange-700" : "text-muted-foreground"} />
              </button>
            ))}
          </div>
          {pagination}
        </div>
        {current && <aside id="review-preview" ref={preview} aria-label="Review preview"
          className="flex min-h-0 min-w-0 scroll-mt-20 flex-col overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="flex min-h-14 shrink-0 items-center justify-between gap-2 border-b px-5">
            <h2 className="font-bold">Review preview</h2>
            <span className="rounded-md bg-secondary px-2 py-1 text-xs font-bold capitalize">{status}</span>
          </div>
          <div key={current.id} className="min-h-0 space-y-4 p-5 @4xl:flex-1 @4xl:overflow-y-auto @4xl:overscroll-contain">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold wrap-anywhere">{current.product}</h3>
              <Stars rating={current.rating} />
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-orange-100 font-bold text-orange-900">
                {Array.from(current.name)[0]?.toUpperCase()}
              </span>
              <span className="min-w-0 font-semibold wrap-anywhere">{current.name}</span>
              <span className="ml-auto"><ReviewDate date={current.updated_at} /></span>
            </div>
            {current.comment && <p className="text-sm leading-relaxed whitespace-pre-line wrap-anywhere">{current.comment}</p>}
            <ReviewPhotos id={current.id} count={current.photo_count} expanded />
            {current.rejection_reason && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-900 wrap-anywhere">
              <strong className="block">Reason for rejection</strong>{current.rejection_reason}
            </p>}
          </div>
          {status === "pending" && <ModerationActions key={`actions-${current.id}`} review={current} />}
        </aside>}
      </div>
    </div>
  );
}
