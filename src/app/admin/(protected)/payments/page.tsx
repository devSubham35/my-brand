import { ListFilters, ListPagination } from "@/components/admin/list-controls";
import { filterValue, listPage, listPageSize, listSearch, paymentFilter } from "@/lib/admin-list";
import { PaymentsDataTable } from "@/features/admin/payments/components/payments-table";
import { PageHeader } from "@/components/common/page-header";
import { requireAdminPage } from "@/server/admin/auth";
import { listPayments } from "@/server/admin/service";

export const dynamic = "force-dynamic";

const text = (value: unknown) => (typeof value === "string" ? value : "—");

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ column?: string; page?: string; pageSize?: string; q?: string; status?: string }>;
}) {
  await requireAdminPage();
  const query = await searchParams;
  const page = listPage(query.page);
  const pageSize = listPageSize(query.pageSize);
  const payments = await listPayments(listSearch(query.q), filterValue(paymentFilter, query.status), page, query.column, pageSize);

  return (
    <>
      <PageHeader
        title="Payments"
      />
      <ListFilters label="Search payments" placeholder="Payment ID or order reference" fields={[{ ...paymentFilter, name: "status" }]} />
      <PaymentsDataTable data={payments.map((payment) => ({ id: text(payment.id), reference: text(payment.reference), razorpayPaymentId: text(payment.razorpay_payment_id), razorpayOrderId: text(payment.razorpay_order_id), paymentMethod: text(payment.payment_method), amountPaise: Number(payment.amount_paise) || 0, refundedAmountPaise: Number(payment.refunded_amount_paise) || 0, currency: text(payment.currency), status: text(payment.status), requiresReview: payment.requires_review === true, reviewReason: text(payment.review_reason), signatureVerifiedAt: payment.signature_verified_at ? String(payment.signature_verified_at) : null, createdAt: String(payment.created_at) }))} />
      <ListPagination page={page} pageSize={pageSize} total={Number(payments[0]?.total_count ?? 0)} />
    </>
  );
}
