"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { RetryButton } from "@/components/ui/retry-button";

export default function StorefrontError({ reset }: { reset: () => void }) {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center bg-background px-5 text-center">
      <p className="text-xs font-black uppercase tracking-[0.2em] text-primary/55">Something crunched</p>
      <h1 className="mt-4 max-w-2xl text-4xl font-black tracking-[-0.05em] text-primary">This page could not be loaded.</h1>
      <p className="mt-4 text-sm leading-6 text-muted-foreground">Please retry, or return to the storefront.</p>
      <div className="mt-7 flex gap-3"><RetryButton reset={reset} /><Button variant="outline" asChild><Link href="/">Go home</Link></Button></div>
    </div>
  );
}
