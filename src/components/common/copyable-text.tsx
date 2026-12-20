"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export function CopyableText({ value, label = "Copy value" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="inline-flex max-w-full items-center gap-1.5">
      <span className="min-w-0 break-all">{value}</span>
      <button
        type="button"
        aria-label={copied ? "Copied" : label}
        className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-primary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            toast.success("Copied to clipboard.");
            window.setTimeout(() => setCopied(false), 1500);
          } catch {
            toast.error("Could not copy to clipboard.");
          }
        }}
      >
        {copied ? <Check className="size-3.5 text-green-700" /> : <Copy className="size-3.5" />}
      </button>
    </span>
  );
}
