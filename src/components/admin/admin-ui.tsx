import { cn } from "@/lib/utils";

export function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description?: string; action?: React.ReactNode }) {
  return <header className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-xs font-black uppercase tracking-[0.18em] text-primary/45">{eyebrow}</p><h1 className="mt-2 font-display text-4xl uppercase tracking-[-0.05em] text-primary sm:text-5xl">{title}</h1>{description && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{description}</p>}</div>{action}</header>;
}

export function StatusChip({ value }: { value: string }) {
  const positive = ["paid", "confirmed", "delivered", "processed", "active"].includes(value);
  const warning = ["pending", "pending_payment", "processing", "packed", "shipped", "refund_pending"].includes(value);
  return <span className={cn("inline-flex rounded-full px-2.5 py-1 text-[0.65rem] font-black uppercase tracking-wide", positive ? "bg-green-100 text-green-800" : warning ? "bg-amber-100 text-amber-800" : "bg-slate-200 text-slate-700")}>{value.replaceAll("_", " ")}</span>;
}

export function Notice({ error, saved }: { error?: string; saved?: string }) {
  if (!error && !saved) return null;
  return <p className={cn("mb-5 rounded-xl border p-3 text-sm font-bold", error ? "border-red-200 bg-red-50 text-red-800" : "border-green-200 bg-green-50 text-green-800")}>{error ?? saved}</p>;
}

