"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function useCopyFeedback() {
  const [message, setMessage] = useState("");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Copied!");
    } catch {
      setMessage("Copy failed");
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(""), 1500);
  }

  return { copy, message, copied: message === "Copied!" };
}

export function CopyableText({ value, label = "Copy value", displayValue }: {
  value: string;
  label?: string;
  displayValue?: string;
}) {
  const { copy, message, copied } = useCopyFeedback();
  return (
    <span className="relative inline-flex max-w-full items-center gap-1.5">
      <span className="min-w-0 break-all" title={displayValue ? value : undefined}>{displayValue ?? value}</span>
      <button
        type="button"
        aria-label={label}
        className="grid size-7 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-primary"
        onClick={() => copy(value)}
      >
        {copied ? <Check strokeWidth={3} className="size-4 rounded-full bg-green-700 p-0.5 text-white" /> : <Copy className="size-3.5" />}
      </button>
      <span
        role="status"
        className={`pointer-events-none absolute left-full z-10 whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium empty:p-0 ${copied ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}
      >
        {message}
      </span>
    </span>
  );
}
