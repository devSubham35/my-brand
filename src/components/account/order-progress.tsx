import { Check, ClipboardCheck, CookingPot, House, Package, Truck } from "lucide-react";

const stages = [
  { status: "confirmed", label: "Confirmed", icon: ClipboardCheck },
  { status: "processing", label: "Processing", icon: CookingPot },
  { status: "packed", label: "Packed", icon: Package },
  { status: "shipped", label: "Shipped", icon: Truck },
  { status: "delivered", label: "Delivered", icon: House },
];

export function OrderProgress({ status }: { status: string } | { status?: never; overview: true }) {
  const current = stages.findIndex(stage => stage.status === status);
  if (status !== undefined && current < 0) {
    const label = status === "pending_payment" ? "Awaiting payment" : `Order ${status.replaceAll("_", " ")}`;
    return <p className="order-progress-note">{label}</p>;
  }

  return (
    <ol className="order-progress" aria-label={status === undefined ? "Delivery stages" : "Delivery progress"}>
      {stages.map(({ status, label, icon: Icon }, index) => (
        <li key={status} aria-current={index === current ? "step" : undefined} data-reached={index <= current}>
          <span>{index < current ? <Check /> : <Icon />}</span>
          {label}
        </li>
      ))}
    </ol>
  );
}
