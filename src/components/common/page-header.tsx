import { cn } from "@/lib/utils";

export function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-end">
      <div>
        <p className="text-xs font-black uppercase tracking-[0.18em] text-primary/45">{eyebrow}</p>
        <h1 className="mt-1 font-display text-3xl uppercase tracking-[-0.04em] text-primary sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export function StatusBadge({ value }: { value: string }) {
  const positive = ["paid", "confirmed", "delivered", "processed", "active"].includes(value);
  const warning = ["pending", "pending_payment", "processing", "packed", "shipped", "refund_pending"].includes(value);
  return <span className={cn("inline-flex rounded-full border px-2.5 py-1 text-[0.65rem] font-black uppercase tracking-wide", positive ? "border-green-200 bg-green-50 text-green-800" : warning ? "border-amber-200 bg-amber-50 text-amber-800" : "border-slate-200 bg-slate-100 text-slate-700")}>{value.replaceAll("_", " ")}</span>;
}

export function Notice({ error, saved }: { error?: string; saved?: string }) {
  if (!error && !saved) return null;
  return <p role="status" className={cn("mb-5 rounded-xl border p-3 text-sm font-bold", error ? "border-red-200 bg-red-50 text-red-800" : "border-green-200 bg-green-50 text-green-800")}>{error ?? saved}</p>;
}
