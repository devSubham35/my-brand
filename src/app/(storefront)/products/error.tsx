"use client";

import { RetryButton } from "@/components/ui/retry-button";

export default function ProductsError({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto flex min-h-[45vh] max-w-2xl flex-col items-center justify-center px-5 text-center">
      <p className="text-xs font-black uppercase tracking-[0.2em] text-primary/55">Something crunched</p>
      <h1 className="mt-4 text-4xl font-black tracking-[-0.05em] text-primary">We could not load the flavour shelf.</h1>
      <p className="mt-4 text-sm leading-6 text-muted-foreground">The database connection may be waking up. Please try once more.</p>
      <RetryButton className="mt-7" reset={reset} />
    </div>
  );
}
