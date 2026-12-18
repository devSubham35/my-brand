import { cn } from "@/lib/utils";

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

export function OrderStatus({ value, className }: { value: string; className?: string }) {
  const tone = value === "paid" || value === "delivered" || value === "confirmed"
    ? "bg-secondary text-primary"
    : value === "failed" || value === "cancelled" || value === "expired"
      ? "bg-red-100 text-red-800"
      : value === "shipped"
        ? "bg-blue-100 text-blue-800"
        : "bg-amber-100 text-amber-900";
  return <span className={cn("inline-flex rounded-full px-3 py-1 text-[0.68rem] font-black uppercase tracking-[0.1em]", tone, className)}>{labels[value] ?? value.replaceAll("_", " ")}</span>;
}
