import { AdminCombobox } from "@/components/admin/admin-combobox";
import { ValidatedForm } from "@/components/admin/validated-form";
import { PaymentsDataTable } from "@/features/admin/payments/components/payments-table";
import { PageHeader } from "@/components/common/page-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireAdminPage } from "@/server/admin/auth";
import { listPayments } from "@/server/admin/service";

export const dynamic = "force-dynamic";

const text = (value: unknown) => (typeof value === "string" ? value : "—");

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  await requireAdminPage();
  const query = await searchParams;
  const payments = await listPayments(query.q, query.status ?? "all");

  return (
    <>
      <PageHeader
        eyebrow="Gateway reconciliation"
        title="Payments"
        description="Read-only payment state from verified callbacks and Razorpay webhooks. There is no manual paid override."
      />
      <ValidatedForm validation="paymentFilter" className="mb-5 grid items-end gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-[1fr_14rem_auto]">
        <div className="space-y-2"><Label htmlFor="payment-search">Search payments</Label><Input id="payment-search" name="q" className="h-11 rounded-xl bg-white" placeholder="Payment ID or order reference" defaultValue={query.q} /></div>
        <AdminCombobox name="status" label="Payment status" defaultValue={query.status ?? "all"} options={[{value:"all",label:"All statuses"},{value:"pending",label:"Pending"},{value:"paid",label:"Paid"},{value:"failed",label:"Failed"},{value:"refunded",label:"Refunded"}]} />
        <SubmitButton className="h-11" size="sm" pendingLabel="Filtering…">Filter</SubmitButton>
      </ValidatedForm>
      <PaymentsDataTable data={payments.map((payment) => ({ id: text(payment.id), reference: text(payment.reference), razorpayPaymentId: text(payment.razorpay_payment_id), razorpayOrderId: text(payment.razorpay_order_id), paymentMethod: text(payment.payment_method), amountPaise: Number(payment.amount_paise) || 0, refundedAmountPaise: Number(payment.refunded_amount_paise) || 0, currency: text(payment.currency), status: text(payment.status), requiresReview: payment.requires_review === true, reviewReason: text(payment.review_reason), signatureVerifiedAt: payment.signature_verified_at ? String(payment.signature_verified_at) : null, createdAt: String(payment.created_at) }))} />
    </>
  );
}
