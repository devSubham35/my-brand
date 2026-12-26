"use client";

import { useMutation } from "@tanstack/react-query";
import { ArrowRight, CircleAlert, CircleCheck, Info, LoaderCircle, LockKeyhole, Timer } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cancelPendingOrder } from "@/server/customer/cancel-order";
import {
  paymentInitiationResponseSchema,
  paymentVerificationResponseSchema,
} from "@/lib/payment-contract";

type RazorpaySuccess = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type RazorpayFailure = {
  error?: { description?: string };
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: "INR";
  name: string;
  image: string;
  description: string;
  order_id: string;
  prefill: { name: string; email: string; contact: string };
  theme: { color: string; backdrop_color: string };
  modal: { confirm_close: boolean; ondismiss: () => void };
  handler: (response: RazorpaySuccess) => void;
};

type RazorpayInstance = {
  open: () => void;
  on: (event: "payment.failed", callback: (response: RazorpayFailure) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

// Fit the wide wordmark inside Razorpay's square tile, including on localhost.
async function checkoutLogo() {
  const logo = new Image();
  logo.src = "/brand-assets/email-logo.png";
  try {
    await logo.decode();
    const tile = document.createElement("canvas");
    tile.width = tile.height = 192;
    const context = tile.getContext("2d");
    if (!context) return logo.src;
    context.fillStyle = "#261914";
    context.fillRect(0, 0, tile.width, tile.height);
    const width = tile.width - 16;
    const height = width * logo.naturalHeight / logo.naturalWidth;
    context.drawImage(logo, 8, (tile.height - height) / 2, width, height);
    return tile.toDataURL();
  } catch {
    return logo.src;
  }
}

function loadRazorpayCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Razorpay Checkout could not load.")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Razorpay Checkout could not load."));
    document.head.append(script);
  });
}

type Reservation = { createdAt: number; expiresAt: number; deadlineLabel: string };

function ReservationTimer({ createdAt, expiresAt, deadlineLabel }: Reservation) {
  const router = useRouter();
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    function tick() {
      const seconds = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setRemaining(seconds);
      if (seconds === 0) {
        clearInterval(interval);
        router.refresh();
      }
    }
    const interval = setInterval(tick, 1000);
    tick();
    return () => clearInterval(interval);
  }, [expiresAt, router]);

  const deadline = new Date(expiresAt);
  const clock = remaining === null ? "––:––" : [Math.floor(remaining / 60), remaining % 60]
    .map(value => String(value).padStart(2, "0")).join(":");

  return (
    <div className="receipt-deadline">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-bold"><Timer className="size-5" />Time to pay</span>
        <strong role="timer" className="text-2xl font-extrabold">{clock}</strong>
      </div>
      <div className="my-2.5 h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
        <div className="h-full origin-left rounded-full bg-current motion-safe:transition-transform"
          style={{ transform: `scaleX(${Math.min(1, (remaining ?? 0) * 1000 / Math.max(1, expiresAt - createdAt))})` }} />
      </div>
      <p className="text-xs leading-5 text-white/80">Reserved until <time dateTime={deadline.toISOString()}>
        {deadlineLabel} IST
      </time></p>
    </div>
  );
}

type RazorpayPaymentButtonProps = Reservation & {
  orderReference: string;
  confirmationToken: string;
};

export function RazorpayPaymentButton({
  orderReference,
  confirmationToken,
  ...reservation
}: RazorpayPaymentButtonProps) {
  const router = useRouter();
  const [notice, setNotice] = useState<{
    tone: "error" | "info" | "success";
    title: string;
    detail?: string;
  } | null>(null);
  const [state, setState] = useState<"idle" | "starting" | "verifying">("idle");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const cancellation = useMutation({
    mutationFn: () => cancelPendingOrder({ orderReference, confirmationToken }),
    retry: false,
    onSuccess: (cancelled) => {
      setConfirmOpen(false);
      if (!cancelled) {
        setNotice({ tone: "error", title: "This order can no longer be cancelled." });
      }
      router.refresh();
    },
  });
  const cancelling = cancellation.isPending || cancellation.data === true;
  const initiationMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/payments/razorpay/initiate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ orderReference, confirmationToken }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const error = payload as { message?: unknown };
        throw new Error(typeof error.message === "string" ? error.message : "Payment could not be started.");
      }
      return paymentInitiationResponseSchema.parse(payload);
    },
  });
  const verificationMutation = useMutation({
    mutationFn: async (response: RazorpaySuccess) => {
      const verificationResponse = await fetch("/api/payments/razorpay/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          orderReference,
          confirmationToken,
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature,
        }),
      });
      const payload: unknown = await verificationResponse.json();
      if (!verificationResponse.ok) {
        const error = payload as { message?: unknown };
        throw new Error(typeof error.message === "string" ? error.message : "Payment verification is still pending.");
      }
      return paymentVerificationResponseSchema.parse(payload);
    },
  });

  async function startPayment() {
    setNotice(null);
    setState("starting");
    try {
      const [payment, image] = await Promise.all([
        initiationMutation.mutateAsync(),
        checkoutLogo(),
        loadRazorpayCheckout(),
      ]);
      if (!window.Razorpay) throw new Error("Razorpay Checkout is unavailable.");

      const checkout = new window.Razorpay({
        key: payment.keyId,
        amount: payment.amountPaise,
        currency: payment.currency,
        name: "BROS MAKHANA",
        image,
        description: `Order ${payment.orderReference}`,
        order_id: payment.razorpayOrderId,
        prefill: payment.customer,
        theme: { color: "#361F17", backdrop_color: "#FFD6A3" },
        modal: {
          confirm_close: true,
          ondismiss: () => setState("idle"),
        },
        handler: (response) => {
          setNotice(null);
          setState("verifying");
          void verificationMutation.mutateAsync(response)
            .then((verified) => {
              setNotice(verified.outcome === "review_required"
                ? { tone: "info", title: "Payment received", detail: "Your order is awaiting review and is not yet confirmed." }
                : { tone: "success", title: "Payment completed" });
              router.refresh();
            })
            .catch((error: unknown) => {
              setNotice({
                tone: "info",
                title: "Payment verification",
                detail: error instanceof Error ? error.message : "Payment verification is still pending.",
              });
            })
            .finally(() => setState("idle"));
        },
      });
      checkout.on("payment.failed", (response) => {
        const description = response.error?.description?.trim();
        setNotice({
          tone: "error",
          title: "Payment failed",
          detail: description && !/^payment failed[.!]?$/i.test(description)
            ? description
            : "Try again or choose another payment method.",
        });
        setState("idle");
      });
      checkout.open();
      setState("idle");
    } catch (error: unknown) {
      setNotice({
        tone: "error",
        title: "Couldn’t start checkout",
        detail: error instanceof Error ? error.message : "Please try again.",
      });
      setState("idle");
    }
  }

  return (
    <div>
      <ReservationTimer {...reservation} />
      <Button
        type="button"
        variant="lime"
        size="lg"
        className="receipt-action mt-5 w-full px-3"
        onClick={() => void startPayment()}
        disabled={state !== "idle" || cancelling}
      >
        {state === "idle" ? <>Pay with Razorpay <ArrowRight className="size-5" /></> : <><LoaderCircle className="size-4 animate-spin" />{state === "verifying" ? "Verifying payment…" : "Starting payment…"}</>}
      </Button>
      {notice && (
        <div
          role={notice.tone === "error" ? "alert" : "status"}
          className={`mt-3 flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-left text-sm leading-5 ${
            notice.tone === "error"
              ? "border-rose-300/25 bg-rose-400/10 text-rose-200"
              : notice.tone === "success"
                ? "border-emerald-300/25 bg-emerald-400/10 text-emerald-200"
                : "border-amber-300/25 bg-amber-400/10 text-amber-200"
          }`}
        >
          {notice.tone === "error" ? <CircleAlert aria-hidden className="size-5 shrink-0" />
            : notice.tone === "success" ? <CircleCheck aria-hidden className="size-5 shrink-0" />
              : <Info aria-hidden className="size-5 shrink-0" />}
          <div className="min-w-0 wrap-anywhere">
            <strong>{notice.title}</strong>
            {notice.detail && <p className="mt-0.5 text-xs leading-5 text-white/85">{notice.detail}</p>}
          </div>
        </div>
      )}
      <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-white/80"><LockKeyhole className="size-3.5" />Secure checkout with Razorpay</p>
      <Dialog open={confirmOpen} onOpenChange={(open) => {
        if (cancelling) return;
        if (open) cancellation.reset();
        setConfirmOpen(open);
      }}>
        <DialogTrigger asChild>
          <button
            type="button"
            disabled={state !== "idle" || cancelling || notice?.tone === "info" || notice?.tone === "success"}
            className="mx-auto mt-2 block min-h-10 cursor-pointer rounded-lg px-4 text-sm font-semibold text-rose-200 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel order
          </button>
        </DialogTrigger>
        <DialogContent showCloseButton={!cancelling} className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel this order?</DialogTitle>
            <DialogDescription>
              Cancelling order <strong className="break-all">{orderReference}</strong> will release your reserved items. You’ll need to place a new order if you change your mind.
            </DialogDescription>
          </DialogHeader>
          {cancellation.isError && (
            <p role="alert" className="text-sm text-red-700">We couldn’t confirm cancellation. Refresh the page to check your order.</p>
          )}
          <DialogFooter className="flex-col">
            <DialogClose asChild>
              <Button className="sm:order-last" disabled={cancelling}>Keep order</Button>
            </DialogClose>
            <Button variant="outline" disabled={cancelling} onClick={() => cancellation.mutate()}>
              {cancelling ? "Cancelling…" : "Yes, cancel order"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
