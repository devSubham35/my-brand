import { randomUUID } from "node:crypto";

import { initiateRefundAction } from "@/app/admin/actions";
import { AdminCombobox } from "@/components/admin/admin-combobox";
import { ValidatedForm } from "@/components/admin/validated-form";
import { RefundsDataTable } from "@/features/admin/refunds/components/refunds-table";
import { Notice, PageHeader } from "@/components/common/page-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { formatPrice } from "@/lib/format";
import { requireAdminPage } from "@/server/admin/auth";
import { listPayments, listRefunds } from "@/server/admin/service";

export const dynamic = "force-dynamic";
const t=(value:unknown)=>typeof value==="string"?value:"—";

export default async function RefundsPage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  await requireAdminPage();
  const query=await searchParams; const [refunds,payments]=await Promise.all([listRefunds(),listPayments("","paid")]);
  const refundable=payments.filter((payment)=>Boolean(payment.razorpay_payment_id)&&Number(payment.amount_paise)>Number(payment.refunded_amount_paise));
  return <><PageHeader eyebrow="Payment returns" title="Refunds" description="Razorpay remains authoritative. An admin request stays pending until a verified provider response or webhook reconciles it." /><Notice error={query.error} saved={query.saved}/>
    <div className="grid gap-6 xl:grid-cols-[22rem_1fr]"><ValidatedForm validation="refund" action={initiateRefundAction} className="h-fit space-y-4 rounded-2xl border border-primary/10 bg-white p-5 shadow-sm"><h2 className="font-black text-primary">Initiate refund</h2><p className="text-xs leading-5 text-muted-foreground">Partial refunds are supported. Remaining balance is revalidated transactionally.</p><input type="hidden" name="idempotencyKey" value={randomUUID()}/><AdminCombobox name="paymentId" label="Captured payment" required placeholder="Select a payment" searchPlaceholder="Search orders or payments…" emptyMessage="No refundable payment found." options={refundable.map((payment)=>({value:t(payment.id),label:`${t(payment.reference)} · ${formatPrice((Number(payment.amount_paise)||0)-(Number(payment.refunded_amount_paise)||0))} remaining`}))} /><div className="space-y-2"><Label htmlFor="refund-amount">Amount (paise)</Label><Input id="refund-amount" className="h-11 rounded-xl bg-white" name="amountPaise" type="number" min="1"/></div><div className="space-y-2"><Label htmlFor="refund-reason">Reason</Label><Textarea id="refund-reason" name="reason" rows={3}/></div><div className="space-y-2"><Label htmlFor="refund-confirmation">Type REFUND to confirm</Label><Input id="refund-confirmation" className="h-11 rounded-xl bg-white" name="confirmation" autoComplete="off"/></div><SubmitButton variant="lime" pendingLabel="Submitting refund…">Submit to Razorpay</SubmitButton></ValidatedForm>
      <RefundsDataTable data={refunds.map((refund) => ({ id: t(refund.id), reference: t(refund.reference), razorpayPaymentId: t(refund.razorpay_payment_id), razorpayRefundId: t(refund.razorpay_refund_id), amountPaise: Number(refund.amount_paise) || 0, status: t(refund.status), providerStatus: t(refund.provider_status), reason: t(refund.reason), adminEmail: t(refund.admin_email), createdAt: String(refund.created_at) }))} /></div>
  </>;
}
