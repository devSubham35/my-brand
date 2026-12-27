"use client";

import Image from "next/image";
import { Pencil, Plus, Star, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { authClient } from "@/lib/auth/client";
import { reviewPhotoMaxBytes, reviewPhotoPresets } from "@/lib/review-photo";
import { submitReview } from "@/server/customer/review-actions";
import { markReviewPrompted, openOrderReview, type ReviewItem } from "@/server/customer/review-prompt";
import styles from "./rating.module.css";

const reactions = ["", "😞", "😕", "🙂", "😋", "🤩"];

function celebrateReview() {
  if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches || !Element.prototype.animate) return;

  // Keep the burst visible after the review dialog unmounts.
  const layer = document.createElement("div");
  layer.className = styles.celebration;
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);
  window.setTimeout(() => layer.remove(), 1800);

  const colors = ["#ff922b", "#ffca28", "#fa5266", "#7054eb", "#00aa88"];
  for (let i = 0; i < 60; i++) {
    const piece = document.createElement("i");
    piece.style.backgroundColor = colors[i % colors.length];
    layer.append(piece);
    const x = (Math.random() - 0.5) * Math.min(window.innerWidth, 1050);
    const rise = 18 + Math.random() * 38;
    const spin = x < 0 ? -1 : 1;
    piece.animate([
      { transform: "translate(0, 0) scale(.3)", easing: "ease-out" },
      { transform: `translate(${x * 0.8}px, -${rise}vh) rotate(${spin * 250}deg)`, offset: 0.38, easing: "ease-in" },
      { transform: `translate(${x}px, 40vh) rotate(${spin * 750}deg) rotateX(540deg)`, opacity: 0 },
    ], { duration: 1100 + Math.random() * 550, fill: "forwards" });
  }
}

async function preparePhoto(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error("Choose a JPEG, PNG or WebP photo up to 10 MB.");
  }
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare this photo.");
    for (const { edge, quality } of reviewPhotoPresets) {
      const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", quality / 100));
      if (blob && blob.size <= reviewPhotoMaxBytes) return blob;
    }
    throw new Error("Please choose a smaller photo.");
  } finally { bitmap.close(); }
}

type ReviewPhoto = { url: string; blob?: Blob; index?: number };

function RatingForm({ item, onSaved, busy, setBusy }: {
  item: ReviewItem; onSaved: () => void; busy: boolean; setBusy: (value: boolean) => void;
}) {
  const [rating, setRating] = useState(item.rating ?? 0);
  const [reaction, setReaction] = useState(0);
  const [comment, setComment] = useState(item.comment ?? "");
  const [originalPhotos] = useState<(ReviewPhoto | null)[]>(() =>
    Array.from({ length: 3 }, (_, i) => i < item.photoCount ? {
      url: "/api/review-photos/" + item.reviewId + "?index=" + (i + 1),
      index: i + 1,
    } : null),
  );
  const [photos, setPhotos] = useState(originalPhotos);
  const changed = rating !== (item.rating ?? 0) ||
    comment.trim() !== (item.comment ?? "").trim() ||
    photos.some((photo, index) => photo !== originalPhotos[index]);
  const canSubmit = changed && rating > 0 && !busy;
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, []);

  async function choosePhotos(files: File[], slot: number) {
    const available = [slot, ...photos.flatMap((photo, i) => !photo && i !== slot ? [i] : [])];
    if (files.length > available.length) {
      setError("You can add up to 3 photos per review.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const blobs = [];
      for (const file of files) blobs.push(await preparePhoto(file));
      const next = [...photos];
      blobs.forEach((blob, i) => {
        const url = URL.createObjectURL(blob);
        previews.current.add(url);
        next[available[i]] = { url, blob };
      });
      setPhotos(next);
    } catch (cause) {
      setError(cause instanceof Error && /photo|JPEG/.test(cause.message) ? cause.message : "Could not read that image. Try another photo.");
    } finally {
      setBusy(false);
    }
  }
  const [error, setError] = useState("");

  function discardChanges() {
    previews.current.forEach(url => URL.revokeObjectURL(url));
    previews.current.clear();
    setPhotos(originalPhotos);
    setRating(item.rating ?? 0);
    setReaction(0);
    setComment(item.comment ?? "");
    setError("");
  }

  return <form className="space-y-4" onSubmit={async event => {
    event.preventDefault();
    if (!canSubmit) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      for (const photo of photos) {
        if (!photo) continue;
        if (photo.blob) form.append("photo", photo.blob, "review.webp");
        else if (photo.index) form.append("keepPhoto", String(photo.index));
      }
      const result = await submitReview(item.id, form);
      if (result.error) setError(result.error);
      else {
        toast.success("Thanks for your review!", { description: "Your review is pending approval." });
        onSaved();
        celebrateReview();
      }
    } catch {
      setError("Could not send your review. Please try again.");
    } finally { setBusy(false); }
  }}>
    <fieldset disabled={busy} className="space-y-4">
      <fieldset><legend className="sr-only">Your rating</legend>
        <div className="flex justify-center gap-1 sm:gap-3">{[1, 2, 3, 4, 5].map(value => <label key={value} className="cursor-pointer">
          <input type="radio" name="rating" required value={value} checked={rating === value}
            onChange={() => { setRating(value); setReaction(value); }} className="peer sr-only" aria-label={value + " out of 5 stars"} />
          <span className="relative grid size-11 place-items-center rounded-md peer-focus-visible:ring-2">
            {reaction === value && (
              <span aria-hidden="true" className={styles.reaction} data-score={value}>
                {reactions[value]}
                {value === 5 && Array.from({ length: 8 }, (_, i) => (
                  <span key={i} className={styles.confetti} style={{ rotate: (i * 45) + "deg" }} />
                ))}
              </span>
            )}
            <Star aria-hidden="true" strokeWidth={1.6} className={value <= rating ? "size-9 fill-amber-400 text-primary" : "size-9 fill-white text-primary/40 hover:text-orange-500"} />
          </span>
        </label>)}</div>
        <p aria-live="polite" className="mt-1 text-center text-sm font-bold">
          {["Tap a star to rate", "Poor", "Fair", "Good", "Great", "Loved it!"][rating]}
        </p>
      </fieldset>
      <label className="block text-sm font-bold">Tasting notes <span className="font-normal">(optional)</span>
        <span className="float-right text-xs font-normal tabular-nums text-muted-foreground">{comment.length}/600</span>
        <textarea name="comment" value={comment} onChange={event => setComment(event.target.value)} maxLength={600}
          placeholder="How were the flavour and crunch?" className="mt-2 block h-24 w-full resize-none overflow-y-auto overscroll-contain rounded-md border border-primary/20 bg-white p-3 font-normal focus:outline-primary" />
      </label>
      <fieldset className="min-w-0">
        <legend className="w-full text-sm font-bold">
          Photos <span className="font-normal">(optional)</span>
          <span className="float-right text-xs font-normal tabular-nums text-muted-foreground">{photos.filter(Boolean).length}/3</span>
        </legend>
        <div className="mt-3 grid w-full grid-cols-3 gap-3">
          {photos.map((photo, index) => photo ? (
            <div key={photo.url} className="relative h-24 rounded-lg border border-primary/15 bg-white">
              <Image unoptimized src={photo.url} alt={"Review photo " + (index + 1)} fill className="object-contain p-2" />
              <button type="button" aria-label={"Remove photo " + (index + 1)}
                className="absolute -top-2 -right-1.5 grid size-7 place-items-center rounded-md border border-primary/10 bg-white text-primary shadow-sm hover:bg-red-50 hover:text-red-700 focus-visible:ring-2"
                onClick={() => {
                  if (previews.current.delete(photo.url)) URL.revokeObjectURL(photo.url);
                  setPhotos(photos.map(entry => entry === photo ? null : entry));
                  setError("");
                }}>
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          ) : (
          <label key={index} title="Add a photo (JPG, PNG or WebP up to 10 MB)" className="flex h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-primary/35 bg-white/60 text-xs font-bold text-primary/75 transition hover:border-primary hover:bg-orange-50 focus-within:ring-2">
            <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={"Add photo " + (index + 1)}
              onChange={event => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = "";
                if (files.length) void choosePhotos(files, index);
              }} />
            <Plus aria-hidden="true" size={24} /> Add photo
          </label>
        ))}
        </div>
        {photos.includes(null) && <p className="mt-2 text-xs text-muted-foreground">JPG, PNG or WebP · 10 MB max per photo</p>}
      </fieldset>
      {item.status && <p className="text-xs font-bold">{item.status === "rejected" ? "Changes requested: " + item.reason : item.status === "published" ? "Published review" : "Pending review"}</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="grid grid-cols-2 gap-2 text-sm font-bold">
        <button type="button" disabled={busy || !changed} onClick={discardChanges}
          className="min-h-11 rounded-md border border-primary/25 px-2 text-primary enabled:hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50">
          Discard changes
        </button>
        <button type="submit" disabled={!canSubmit}
          className="min-h-11 rounded-md bg-primary px-2 text-white enabled:hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50">
          {busy ? "Please wait…" : item.reviewId ? "Save changes" : "Send review"}
        </button>
      </div>
    </fieldset>
  </form>;
}

function ReviewModal({ items, close }: { items: ReviewItem[]; close: () => void }) {
  const [selected, select] = useState(items.find(item => !item.reviewId)?.id ?? items[0].id);
  const [busy, setBusy] = useState(false);
  const item = items.find(entry => entry.id === selected)!;
  return <Dialog open onOpenChange={open => { if (!open && !busy) close(); }}>
    <DialogContent data-lenis-prevent className="max-h-[92dvh] gap-0 overflow-y-auto rounded-xl border-0 bg-background p-0 sm:max-w-md"
      closeButtonClassName="top-3 right-3 grid size-8 place-items-center rounded-md bg-white/60 opacity-100 hover:bg-white">
      <header className="bg-[#ffad54] px-6 py-5 pr-12 text-primary">
        <DialogTitle className="font-['Anton'] text-3xl uppercase">{item.reviewId ? "Edit review" : "Rate the crunch"}</DialogTitle>
        <DialogDescription className="mt-1 break-words text-sm font-bold text-primary">{item.name}</DialogDescription>
      </header>
      <div className="min-w-0 space-y-4 p-4 sm:px-6 sm:pb-6">
        {items.length > 1 && <label className="block text-sm font-bold">Choose a flavour
          <select value={selected} disabled={busy} onChange={event => select(event.target.value)} className="mt-1 block w-full rounded-lg border bg-white p-2">
            {items.map(entry => <option key={entry.id} value={entry.id}>{entry.name}{entry.reviewId ? " (reviewed)" : ""}</option>)}
          </select>
        </label>}
        <RatingForm key={item.id} item={item} busy={busy} setBusy={setBusy} onSaved={close} />
      </div>
    </DialogContent>
  </Dialog>;
}

export function OrderReviewButton({ reference, items, label, className = "order-rate" }: {
  reference: string;
  items: ReviewItem[];
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  if (!items.length) return null;
  const remaining = items.filter(item => !item.reviewId).length;
  const Icon = remaining ? Star : Pencil;
  const action = remaining === 0
    ? (items.length === 1 ? "Edit review" : "Edit reviews")
    : remaining < items.length
      ? `Rate ${remaining} more`
      : (items.length === 1 ? "Rate product" : "Rate products");
  return <>
    <button type="button" aria-haspopup="dialog" className={className} data-reviewed={remaining === 0}
      onClick={() => {
        setOpen(true);
        void markReviewPrompted(reference).catch(() => toast.error("Could not dismiss the automatic reminder."));
      }}>
      <Icon size={remaining ? 16 : 14} aria-hidden="true" />{label ?? action}
    </button>
    {open && <ReviewModal items={items} close={() => setOpen(false)} />}
  </>;
}

function DeliveryPrompt() {
  const [items, setItems] = useState<ReviewItem[]>([]);
  const showing = useRef(false);
  useEffect(() => {
    let active = true;
    let checking = false;
    async function check() {
      if (checking || showing.current || document.hidden || document.querySelector('[role="dialog"]')) return;
      checking = true;
      try {
        const rows = await openOrderReview();
        if (active && rows.length && !document.querySelector('[role="dialog"]')) {
          showing.current = true;
          setItems(rows);
        }
      } catch { /* Retry on the next foreground check. */ }
      finally { checking = false; }
    }
    const initial = window.setTimeout(check, 1200);
    const timer = window.setInterval(check, 60000);
    document.addEventListener("visibilitychange", check);
    return () => {
      active = false;
      clearTimeout(initial);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return items.length ? <ReviewModal items={items} close={() => { showing.current = false; setItems([]); }} /> : null;
}

export function StorefrontReviewPrompt() {
  const { data } = authClient.useSession();
  return data?.user ? <DeliveryPrompt key={data.user.id} /> : null;
}
