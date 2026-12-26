"use client";

import { LoaderCircle, RotateCcw } from "lucide-react";
import { useState, useTransition } from "react";

import { initiateRefundAction } from "@/app/admin/actions";
import { findRefundablePayments } from "@/app/admin/refund-options";
import { AdminCombobox, type AdminComboboxOption } from "@/components/admin/admin-combobox";
import { ValidatedForm } from "@/components/admin/validated-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { formatPrice } from "@/lib/format";

export function RefundDialog({ idempotencyKey }: { idempotencyKey: string }) {
  const [open, setOpen] = useState(false);
  const [payment, setPayment] = useState<AdminComboboxOption>();
  const [amount, setAmount] = useState("");
  const [review, setReview] = useState<FormData>();
  const [pending, start] = useTransition();

  function changeOpen(next: boolean) {
    if (pending) return;
    if (next) {
      setPayment(undefined);
      setAmount("");
      setReview(undefined);
    }
    setOpen(next);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="lime" className="w-full px-4">
          <RotateCcw className="size-4" />Initiate refund
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={!pending} className="max-h-[90dvh] gap-5 overflow-y-auto bg-white sm:max-w-md">
        <DialogHeader className="pr-5 text-left">
          <DialogTitle className="text-xl font-extrabold">{review ? "Review refund" : "Initiate refund"}</DialogTitle>
          <DialogDescription>
            {review ? "Check the details before submitting to Razorpay." : "Choose a captured payment for a full or partial refund."}
          </DialogDescription>
        </DialogHeader>

        <ValidatedForm validation="refund" className={review ? "hidden" : "grid min-w-0 gap-5"}
          onValidSubmit={form => setReview(new FormData(form))}>
          <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
          <input type="hidden" name="confirmation" value="REFUND" />
          <AdminCombobox
            name="paymentId" label="Captured payment" required
            className="grid min-w-0 gap-2 space-y-0" labelClassName="font-medium"
            placeholder="Select a payment" searchPlaceholder="Search by order or payment ID"
            emptyMessage="No refundable payment found." searchOptions={findRefundablePayments}
            onValueChange={(_, option) => setPayment(option)}
          />
          <div className="grid gap-2">
            <Label htmlFor="refund-amount" className="justify-between">
              Amount (paise)
              <span className="text-muted-foreground tabular-nums">{Number(amount) > 0 ? formatPrice(Number(amount)) : "100 paise = " + formatPrice(100)}</span>
            </Label>
            <Input id="refund-amount" name="amountPaise" type="number" inputMode="numeric" min="1" step="1"
              required value={amount} onChange={event => setAmount(event.target.value)} placeholder="Enter amount in paise" className="h-11" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="refund-reason">Reason</Label>
            <Textarea id="refund-reason" required name="reason" minLength={5} maxLength={500}
              className="h-24 resize-none" placeholder="Explain why this refund is being issued" />
          </div>
          <DialogFooter className="border-t pt-4">
            <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
            <SubmitButton variant="lime" disabled={!payment || !amount}>Review refund</SubmitButton>
          </DialogFooter>
        </ValidatedForm>

        {review && (
          <>
            <dl className="grid min-w-0 gap-4 rounded-lg border bg-muted/40 p-4 text-sm wrap-anywhere">
              <div><dt className="text-muted-foreground">Captured payment</dt><dd className="font-semibold">{payment?.label}</dd></div>
              <div><dt className="text-muted-foreground">Refund amount</dt><dd className="text-xl font-bold">{formatPrice(Number(review.get("amountPaise")))}</dd></div>
              <div><dt className="text-muted-foreground">Reason</dt><dd>{String(review.get("reason"))}</dd></div>
            </dl>
            <DialogFooter>
              <Button type="button" variant="outline" disabled={pending} onClick={() => setReview(undefined)}>Edit</Button>
              <Button type="button" variant="lime" disabled={pending} aria-busy={pending}
                onClick={() => start(async () => { await initiateRefundAction(review); })}>
                {pending && <LoaderCircle className="size-4 animate-spin" />}
                {pending ? "Submitting..." : "Submit to Razorpay"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
