import { CircleCheck, CircleX, Clock3, Package, RotateCcw, Truck } from "lucide-react";

const labels: Record<string, string> = {
  pending_payment: "Payment pending",
  confirmed: "Confirmed",
  processing: "Processing",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  expired: "Expired",
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

const success = "border-emerald-200 bg-emerald-50 text-emerald-800";
const stopped = "border-rose-200 bg-rose-50 text-rose-800";
const progress = "border-blue-200 bg-blue-50 text-blue-800";
const badges: Record<string, [typeof CircleCheck, string]> = {
  paid: [CircleCheck, success],
  delivered: [CircleCheck, success],
  confirmed: [CircleCheck, progress],
  processing: [Clock3, progress],
  packed: [Package, progress],
  shipped: [Truck, "border-indigo-200 bg-indigo-50 text-indigo-800"],
  failed: [CircleX, stopped],
  cancelled: [CircleX, stopped],
  expired: [Clock3, "border-stone-200 bg-stone-100 text-stone-700"],
  refunded: [RotateCcw, "border-violet-200 bg-violet-50 text-violet-800"],
};

export function OrderStatus({ value }: { value: string }) {
  const [Icon, tone] = badges[value] ?? [Clock3, "border-amber-200 bg-amber-50 text-amber-900"];
  return (
    <span data-order-status={value} className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold normal-case tracking-normal ${tone}`}>
      <Icon aria-hidden="true" size={14} className="shrink-0" />
      {labels[value] ?? value.replaceAll("_", " ")}
    </span>
  );
}
