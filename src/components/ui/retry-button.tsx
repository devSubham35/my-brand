"use client";

import { LoaderCircle } from "lucide-react";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";

export function RetryButton({ reset, className }: { reset: () => void; className?: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button className={className} disabled={pending} aria-busy={pending} onClick={() => startTransition(reset)}>
      {pending ? <><LoaderCircle className="size-4 animate-spin" />Retrying…</> : "Try again"}
    </Button>
  );
}
