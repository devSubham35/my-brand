"use client";

import { RetryButton } from "@/components/ui/retry-button";

export default function ProductsError({ reset }: { reset: () => void }) {
  return (
    <div className="store-page snack-width flex max-w-3xl flex-col items-center justify-center text-center">
      <p className="text-xs font-black uppercase tracking-[0.2em] rounded-full bg-accent px-4 py-2 text-primary">Something crunched</p>
      <h1 className="snack-title mt-5">We could not load the flavour shelf.</h1>
      <p className="mt-4 text-sm leading-6 text-muted-foreground">The database connection may be waking up. Please try once more.</p>
      <RetryButton className="mt-7" reset={reset} />
    </div>
  );
}
