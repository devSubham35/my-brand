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

export function CopyableText({ value, label = "Copy value", displayValue, inline = false }: {
  value: string;
  label?: string;
  displayValue?: string;
  inline?: boolean;
}) {
  const { copy, message, copied } = useCopyFeedback();
  const trimmed = value.trim();
  if (!trimmed || trimmed === "—") return <span>—</span>;

  if (inline) {
    return (
      <span className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1">
        <span className="break-all" title={displayValue ? value : undefined}>{displayValue ?? value}</span>
        <button
          type="button"
          aria-label={label}
          onClick={() => copy(value)}
          className={`relative z-10 inline-flex h-7 w-[4.75rem] shrink-0 items-center justify-center gap-1 rounded-lg font-sans text-xs font-semibold transition-colors ${copied
            ? "bg-emerald-700 text-white"
            : message ? "bg-red-700 text-white" : "bg-current/10 hover:bg-current/15"}`}
        >
          {copied ? <Check size={14} strokeWidth={2.5} /> : !message && <Copy size={13} />}
          <span role="status">{message || "Copy"}</span>
        </button>
      </span>
    );
  }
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
