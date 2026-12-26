import { CircleCheck, Clock3 } from "lucide-react";

import { CrunchMascot } from "@/components/brand/crunch-mascot";

export function ReceiptBanner({ paid }: { paid: boolean }) {
  const Icon = paid ? CircleCheck : Clock3;
  return (
    <header className="receipt-banner" data-paid={paid}>
      <div className="receipt-copy">
        <span className="inline-flex items-center gap-2 rounded-full bg-primary px-3 py-1.5 text-xs font-extrabold text-primary-foreground">
          <Icon className="size-4" aria-hidden="true" />
          {paid ? "Payment successful" : "Payment pending"}
        </span>
        <h1 className="snack-title">{paid ? "Crunch secured!" : "One last step."}</h1>
        <p className="text-sm font-medium sm:text-base">
          {paid ? "Your order is confirmed. Follow its journey in My orders." : "Your snacks are reserved. Pay before the hold expires to confirm your order."}
        </p>
      </div>
      <div className="receipt-art" aria-hidden="true">
        <CrunchMascot />
      </div>
      {paid && (
        <div className="receipt-confetti" aria-hidden="true">
          {Array.from({ length: 42 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 113) % 850}ms` }} />
          ))}
        </div>
      )}
    </header>
  );
}
