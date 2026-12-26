"use client";

import { ArrowRight, Mail, Phone, RotateCcw, TriangleAlert, UserRound } from "lucide-react";
import { useState, useTransition } from "react";

import { orderStages } from "@/components/account/order-progress";
import { OrderStatus } from "@/components/account/order-status";
import { OrderTracking } from "@/components/account/order-tracking";
import { AdminCombobox, type AdminComboboxOption } from "@/components/admin/admin-combobox";
import { ValidatedForm } from "@/components/admin/validated-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";

type FulfilmentFormProps = {
  action: (data: FormData) => Promise<void>;
  reference: string;
  customer: { name: string; email: string; phone: string };
  current: string;
  paymentStatus: string;
  options: AdminComboboxOption[];
};

function sequenceWarning(current: string, status: string) {
  if (status === "cancelled") return "This ends fulfilment. Cancelling an order does not issue a refund.";
  const from = orderStages.findIndex(stage => stage.status === current);
  const to = orderStages.findIndex(stage => stage.status === status);
  if (to > from + 1) {
    const skipped = orderStages.slice(from + 1, to).map(stage => stage.label);
    return `This skips ${new Intl.ListFormat("en").format(skipped)}. Check that those steps are complete before updating.`;
  }
}

export function FulfilmentForm({ action, reference, customer, current, paymentStatus, options }: FulfilmentFormProps) {
  const [status, setStatus] = useState("");
  const [reason, setReason] = useState("");
  const [review, setReview] = useState<FormData>();
  const [pending, startTransition] = useTransition();
  const warning = review && sequenceWarning(current, status);
  const canUpdate = options.some((option) => option.value === status && !option.disabled);

  return (
    <ValidatedForm
      validation="orderStatus"
      onValidSubmit={(form) => {
        if (canUpdate && !pending) setReview(new FormData(form));
      }}
      onReset={() => {
        setStatus("");
        setReason("");
      }}
      className="grid grid-cols-1 gap-4"
    >
      <OrderTracking
        showPlaybackControl={false}
        status={current}
        paymentStatus={paymentStatus}
        preview={status}
        stageAction={(stage, label) => {
          if (!options.some((option) => option.value === stage && !option.disabled)) return null;
          const selected = status === stage;
          return (
            <button
              type="button"
              aria-label={`${selected ? "Undo" : "Select"} ${label}`}
              className="mx-auto mt-1.5 block w-14 max-w-full rounded-md border border-orange-300 bg-orange-50 py-1 text-[11px] font-bold text-orange-900 hover:bg-orange-100 data-[selected=true]:bg-orange-300"
              data-selected={selected}
              onClick={() => setStatus(selected ? "" : stage)}
            >
              {selected ? "Undo" : "Select"}
            </button>
          );
        }}
      />
      <section className="grid gap-4 rounded-2xl border border-primary/10 bg-white p-5 shadow-sm">
        <h2 className="font-black text-primary">Update fulfilment</h2>
        <AdminCombobox
          name="status"
          label="New order status"
          value={status}
          onValueChange={setStatus}
          placeholder="Select a status"
          description={paymentStatus === "paid"
            ? "You can skip ahead, but you can’t return to a previous stage."
            : "Only cancellation is available until payment is confirmed."}
          required
          options={options}
        />
        <div className="space-y-2">
          <Label htmlFor="status-reason">Admin note (optional)</Label>
          <Input
            id="status-reason"
            name="reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className="h-11 rounded-xl bg-white"
            maxLength={500}
            placeholder="Add a note to the order history"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="reset" variant="outline" size="sm" disabled={!status && !reason.trim()}>
            <RotateCcw aria-hidden className="size-4" />
            Discard
          </Button>
          <SubmitButton className="flex-1 whitespace-nowrap" size="sm" disabled={!canUpdate || pending}>
            Update status
          </SubmitButton>
        </div>
        <p className="text-xs text-muted-foreground">
          This cannot change payment status or historical prices.
        </p>
      </section>
      <Dialog open={!!review} onOpenChange={open => { if (!open && !pending) setReview(undefined); }}>
        <DialogContent
          showCloseButton={!pending}
          closeButtonClassName="grid size-8 place-items-center rounded-lg hover:bg-primary/10"
          className="max-h-[90dvh] grid-cols-1 gap-0 overflow-y-auto rounded-2xl bg-white p-0 sm:max-w-[480px]"
        >
          <DialogHeader className="gap-1 border-b bg-muted/40 py-5 pr-14 pl-5 text-left">
            <DialogTitle className="text-xl leading-tight font-bold">Confirm order status change</DialogTitle>
            <DialogDescription className="text-xs wrap-anywhere">
              Order <span className="font-mono">{reference}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-4 p-5">
            <section aria-label="Customer" className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-orange-100 text-orange-900">
                <UserRound aria-hidden className="size-5" />
              </span>
              <div className="min-w-0 space-y-1">
                <h3 className="font-bold wrap-anywhere">{customer.name}</h3>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span className="flex min-w-0 items-center gap-1.5 wrap-anywhere">
                    <Mail aria-hidden className="size-3.5 shrink-0" />{customer.email}
                  </span>
                  <span className="flex min-w-0 items-center gap-1.5 wrap-anywhere">
                    <Phone aria-hidden className="size-3.5 shrink-0" />{customer.phone}
                  </span>
                </div>
              </div>
            </section>
            <div className="grid items-center justify-items-center gap-2 rounded-xl border bg-muted/20 p-3 min-[400px]:grid-cols-[1fr_auto_1fr]">
              <div className="grid justify-items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">Current status</span>
                <OrderStatus value={current} />
              </div>
              <ArrowRight aria-hidden className="size-5 rotate-90 text-muted-foreground min-[400px]:rotate-0" />
              <div className="grid justify-items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">New status</span>
                <OrderStatus value={status} />
              </div>
            </div>
            {reason.trim() && <p className="text-sm wrap-anywhere"><b className="block">Admin note</b>{reason.trim()}</p>}
            {warning && (
              <div className="flex gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-5 text-amber-950">
                <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-700" />
                <div>
                  <p className="mb-1 font-bold">{status === "cancelled" ? "Order cancellation" : "Out-of-sequence change"}</p>
                  <p>{warning}</p>
                </div>
              </div>
            )}
          </div>
          <DialogFooter className="border-t px-5 py-4">
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>Go back</Button>
            </DialogClose>
            <Button type="button" variant="lime" disabled={!review || pending} aria-busy={pending}
              onClick={() => {
                if (!review || pending) return;
                startTransition(async () => {
                  await action(review);
                  setReview(undefined);
                });
              }}>
              {pending ? "Updating…" : "Confirm update"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ValidatedForm>
  );
}
