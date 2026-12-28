import { CircleCheck, CircleX, Clock3, Package, PackageCheck, RefreshCw, TimerOff, Truck, Undo2 } from "lucide-react";

const labels: Record<string, string> = {
  pending_payment: "Payment pending",
  confirmed: "Confirmed",
  processing: "Processing",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  expired: "Expired",
  processed: "Processed",
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

const success = "border-emerald-200 bg-emerald-100 text-emerald-900";
const stopped = "border-rose-200 bg-rose-100 text-rose-900";
const badges: Record<string, [typeof CircleCheck, string]> = {
  paid: [CircleCheck, success],
  processed: [CircleCheck, success],
  delivered: [PackageCheck, success],
  confirmed: [CircleCheck, "border-blue-200 bg-blue-100 text-blue-900"],
  processing: [RefreshCw, "border-orange-200 bg-orange-100 text-orange-900"],
  packed: [Package, "border-violet-200 bg-violet-100 text-violet-900"],
  shipped: [Truck, "border-cyan-200 bg-cyan-100 text-cyan-900"],
  failed: [CircleX, stopped],
  cancelled: [CircleX, stopped],
  expired: [TimerOff, "border-stone-200 bg-stone-100 text-stone-700"],
  refunded: [Undo2, "border-indigo-200 bg-indigo-100 text-indigo-900"],
};

export function OrderStatus({ value }: { value: string }) {
  const [Icon, tone] = badges[value] ?? [Clock3, "border-amber-200 bg-amber-100 text-amber-900"];
  return (
    <span data-order-status={value} className={`inline-flex min-h-7 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-bold normal-case tracking-normal ${tone}`}>
      <Icon aria-hidden="true" size={15} strokeWidth={2.25} className="shrink-0" />
      {labels[value] ?? value.replaceAll("_", " ")}
    </span>
  );
}
