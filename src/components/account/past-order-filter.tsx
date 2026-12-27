"use client";

import { CircleX, ClipboardList, PackageCheck, TimerOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { orderHistory, pastStatuses, type PastStatus } from "@/lib/order-history";

const icons = {
  delivered: <PackageCheck aria-hidden className="size-4 text-emerald-700" />,
  cancelled: <CircleX aria-hidden className="size-4 text-red-600" />,
  expired: <TimerOff aria-hidden className="size-4 text-stone-600" />,
};

export function PastOrderFilter({ status }: { status?: PastStatus }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Select value={status ?? "all"} disabled={pending}
      onValueChange={value => {
        const { search } = orderHistory({ filter: "past", status: value });
        startTransition(() => router.replace("/account/orders" + search(), { scroll: false }));
      }}>
      <SelectTrigger aria-label="Past order status" className="w-40 rounded-lg bg-white font-medium data-[size=default]:h-10">
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="end" className="rounded-lg bg-white shadow-lg">
        <SelectItem value="all" className="min-h-10">
          <ClipboardList aria-hidden className="size-4 text-current" /> All statuses
        </SelectItem>
        {pastStatuses.map(value => (
          <SelectItem key={value} value={value} className="min-h-10">
            {icons[value]}{value[0].toUpperCase() + value.slice(1)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
