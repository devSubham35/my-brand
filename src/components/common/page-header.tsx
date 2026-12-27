import { ToastNotice } from "@/components/common/toast-notice";
import { cn } from "@/lib/utils";

export function PageHeader({ title, action, beforeTitle }: { title: string; action?: React.ReactNode; beforeTitle?: React.ReactNode }) {
  return (
    <header className="sticky top-16 z-20 -mx-4 -mt-4 mb-6 flex flex-col justify-between gap-4 border-b border-border bg-background/95 px-4 py-3 shadow-sm backdrop-blur sm:-mx-6 sm:-mt-6 sm:flex-row sm:items-center sm:px-6 lg:top-0 lg:-mx-8 lg:-mt-8 lg:h-18 lg:px-8 lg:py-2">
      <div className="flex items-center gap-3">
        {beforeTitle}
        <h1 className="font-display text-3xl uppercase tracking-[-0.04em] text-primary sm:text-4xl">{title}</h1>
      </div>
      {action && <div className="w-full shrink-0 sm:w-auto">{action}</div>}
      <div className="admin-progress" role="progressbar" aria-label="Loading results" />
    </header>
  );
}

export function StatusBadge({ value }: { value: string }) {
  const positive = ["paid", "confirmed", "delivered", "processed", "active"].includes(value);
  const warning = ["pending", "pending_payment", "processing", "packed", "shipped", "refund_pending"].includes(value);
  return <span className={cn("inline-flex rounded-full border px-2.5 py-1 text-[0.65rem] font-black uppercase tracking-wide", positive ? "border-green-200 bg-green-50 text-green-800" : warning ? "border-amber-200 bg-amber-50 text-amber-800" : "border-slate-200 bg-slate-100 text-slate-700")}>{value.replaceAll("_", " ")}</span>;
}

export function Notice({ error, saved }: { error?: string; saved?: string }) {
  return <ToastNotice error={error} saved={saved} />;
}
