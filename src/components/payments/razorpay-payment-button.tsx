"use client";

import { useMutation } from "@tanstack/react-query";
import { CreditCard, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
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

type RazorpayPaymentButtonProps = {
  orderReference: string;
  confirmationToken: string;
};

export function RazorpayPaymentButton({
  orderReference,
  confirmationToken,
}: RazorpayPaymentButtonProps) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "starting" | "verifying">("idle");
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
    setState("starting");
    try {
      const [payment] = await Promise.all([
        initiationMutation.mutateAsync(),
        loadRazorpayCheckout(),
      ]);
      if (!window.Razorpay) throw new Error("Razorpay Checkout is unavailable.");

      const checkout = new window.Razorpay({
        key: payment.keyId,
        amount: payment.amountPaise,
        currency: payment.currency,
        name: "BROS MAKHANA",
        description: `Order ${payment.orderReference}`,
        order_id: payment.razorpayOrderId,
        prefill: payment.customer,
        theme: { color: "#183D2B", backdrop_color: "#A8D500" },
        modal: {
          confirm_close: true,
          ondismiss: () => setState("idle"),
        },
        handler: (response) => {
          setState("verifying");
          void verificationMutation.mutateAsync(response)
            .then((verified) => {
              if (verified.outcome === "review_required") {
                toast.warning("Payment received — review required.", {
                  description: "The order has not been confirmed yet.",
                  duration: 8000,
                });
              } else {
                toast.success("Payment verified successfully.");
              }
              router.refresh();
            })
            .catch((error: unknown) => {
              toast.error(
                error instanceof Error
                  ? error.message
                  : "Payment verification is still pending.",
                { duration: 8000 },
              );
            })
            .finally(() => setState("idle"));
        },
      });
      checkout.on("payment.failed", (response) => {
        toast.error(response.error?.description ?? "Payment failed. You can safely retry.");
        setState("idle");
      });
      checkout.open();
      setState("idle");
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Payment could not be started.");
      setState("idle");
    }
  }

  return (
    <div className="mt-6">
      <Button
        type="button"
        variant="lime"
        size="lg"
        className="w-full"
        onClick={() => void startPayment()}
        disabled={state !== "idle"}
      >
        {state === "idle" ? <><CreditCard className="size-4" />Pay securely with Razorpay</> : <><LoaderCircle className="size-4 animate-spin" />{state === "verifying" ? "Verifying payment…" : "Starting payment…"}</>}
      </Button>
      <p className="mt-3 text-center text-[0.7rem] leading-5 text-muted-foreground">Cards, UPI, netbanking, wallets and other methods appear according to your Razorpay account configuration.</p>
    </div>
  );
}
