"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { RetryButton } from "@/components/ui/retry-button";

export default function StorefrontError({ reset }: { reset: () => void }) {
  return (
    <div className="store-page snack-width flex max-w-3xl flex-col items-center justify-center text-center">
      <p className="text-xs font-black uppercase tracking-[0.2em] rounded-full bg-accent px-4 py-2 text-primary">Something crunched</p>
      <h1 className="snack-title mt-5">This page could not be loaded.</h1>
      <p className="mt-4 text-sm leading-6 text-muted-foreground">Please retry, or return to the storefront.</p>
      <div className="mt-7 flex gap-3"><RetryButton reset={reset} /><Button variant="outline" asChild><Link href="/">Go home</Link></Button></div>
    </div>
  );
}
