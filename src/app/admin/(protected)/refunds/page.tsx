import { randomUUID } from "node:crypto";

import { initiateRefundAction } from "@/app/admin/actions";
import { AdminCombobox } from "@/components/admin/admin-combobox";
import { ConfirmSubmitButton } from "@/components/admin/confirm-submit-button";
import { ValidatedForm } from "@/components/admin/validated-form";
import { Notice, PageHeader } from "@/components/common/page-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RefundsDataTable } from "@/features/admin/refunds/components/refunds-table";
import { formatPrice } from "@/lib/format";
import { requireAdminPage } from "@/server/admin/auth";
import { listPayments, listRefunds } from "@/server/admin/service";

export const dynamic = "force-dynamic";
const text = (value: unknown) => typeof value === "string" ? value : "—";

export default async function RefundsPage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  await requireAdminPage();
  const query = await searchParams;
  const [refunds, payments] = await Promise.all([listRefunds(), listPayments("", "paid")]);
  const refundable = payments.filter((payment) => Boolean(payment.razorpay_payment_id) && Number(payment.amount_paise) > Number(payment.refunded_amount_paise));

  return (
    <>
      <PageHeader title="Refunds" />
      <Notice error={query.error} saved={query.saved} />
      <div className="grid gap-6 xl:grid-cols-[22rem_1fr]">
        <ValidatedForm validation="refund" action={initiateRefundAction} className="h-fit space-y-4 rounded-2xl border border-primary/10 bg-white p-5 shadow-sm">
          <h2 className="font-black text-primary">Initiate refund</h2>
          <p className="text-xs leading-5 text-muted-foreground">Partial refunds are supported. Remaining balance is revalidated transactionally.</p>
          <input type="hidden" name="idempotencyKey" value={randomUUID()} />
          <input type="hidden" name="confirmation" value="REFUND" />
          <AdminCombobox
            name="paymentId"
            label="Captured payment"
            required
            placeholder="Select a payment"
            searchPlaceholder="Search orders or payments…"
            emptyMessage="No refundable payment found."
            options={refundable.map((payment) => ({
              value: text(payment.id),
              label: `${text(payment.reference)} · ${formatPrice((Number(payment.amount_paise) || 0) - (Number(payment.refunded_amount_paise) || 0))} remaining`,
            }))}
          />
          <div className="space-y-2">
            <Label htmlFor="refund-amount">Amount (paise)</Label>
            <Input id="refund-amount" className="h-11 rounded-md bg-white" name="amountPaise" type="number" placeholder="Enter the refund amount in paise" min="1" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="refund-reason">Reason</Label>
            <Textarea id="refund-reason" name="reason" rows={3} placeholder="Explain why this refund is being issued" />
          </div>
          <ConfirmSubmitButton
            variant="lime"
            title="Submit refund?"
            message="This will send the refund request to Razorpay. Verify the payment, amount and reason before continuing."
            confirmLabel="Submit refund"
            pendingLabel="Submitting refund…"
            destructive
          >
            Submit to Razorpay
          </ConfirmSubmitButton>
        </ValidatedForm>
        <RefundsDataTable data={refunds.map((refund) => ({
          id: text(refund.id),
          reference: text(refund.reference),
          razorpayPaymentId: text(refund.razorpay_payment_id),
          razorpayRefundId: text(refund.razorpay_refund_id),
          amountPaise: Number(refund.amount_paise) || 0,
          status: text(refund.status),
          providerStatus: text(refund.provider_status),
          reason: text(refund.reason),
          adminEmail: text(refund.admin_email),
          createdAt: String(refund.created_at),
        }))} />
      </div>
    </>
  );
}
