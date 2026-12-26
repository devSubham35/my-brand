import "./order-tracking.css";
import type { ReactNode } from "react";
import { Check, ClipboardCheck, CookingPot, House, Package, Truck } from "lucide-react";

export const orderStages = [
  { status: "confirmed", label: "Confirmed", icon: ClipboardCheck },
  { status: "processing", label: "Processing", icon: CookingPot },
  { status: "packed", label: "Packed", icon: Package },
  { status: "shipped", label: "Shipped", icon: Truck },
  { status: "delivered", label: "Delivered", icon: House },
];

export type StageAction = (status: string, label: string) => ReactNode;

export function OrderProgress({ status, stageAction }: { status: string; stageAction?: StageAction } | { status?: never; overview: true; stageAction?: never }) {
  const current = orderStages.findIndex(stage => stage.status === status);
  if (status !== undefined && current < 0) {
    const label = status === "pending_payment" ? "Awaiting payment" : `Order ${status.replaceAll("_", " ")}`;
    return <p className="order-progress-note">{label}</p>;
  }

  return (
    <ol className="order-progress" aria-label={status === undefined ? "Delivery stages" : "Delivery progress"}>
      {orderStages.map(({ status, label, icon: Icon }, index) => (
        <li key={status} aria-current={index === current ? "step" : undefined} data-reached={index <= current}>
          <span>{index < current ? <Check /> : <Icon />}</span>
          {label}
          {stageAction?.(status, label)}
        </li>
      ))}
    </ol>
  );
}
