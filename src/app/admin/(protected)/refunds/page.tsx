import { ListFilters, ListPagination } from "@/components/admin/list-controls";
import { filterValue, listPage, listPageSize, listSearch, refundFilters } from "@/lib/admin-list";
import { randomUUID } from "node:crypto";

import { Notice, PageHeader } from "@/components/common/page-header";
import { RefundDialog } from "@/features/admin/refunds/components/refund-dialog";
import { RefundsDataTable } from "@/features/admin/refunds/components/refunds-table";
import { requireAdminPage } from "@/server/admin/auth";
import { listRefunds } from "@/server/admin/service";

export const dynamic = "force-dynamic";
const text = (value: unknown) => typeof value === "string" ? value : "—";

export default async function RefundsPage({ searchParams }: { searchParams: Promise<{ page?: string; pageSize?: string; q?: string; status?: string; error?: string; saved?: string }> }) {
  await requireAdminPage();
  const query = await searchParams;
  const idempotencyKey = randomUUID();
  const page = listPage(query.page);
  const pageSize = listPageSize(query.pageSize);
  const refunds = await listRefunds(listSearch(query.q), filterValue(refundFilters[0], query.status), page, pageSize);

  return (
    <>
      <PageHeader title="Refunds" />
      <Notice error={query.error} saved={query.saved} />
      <ListFilters
        label="Search refunds"
        placeholder="Order, payment, refund ID, admin or reason"
        fields={refundFilters}
        action={<RefundDialog key={idempotencyKey} idempotencyKey={idempotencyKey} />}
      />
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
      <ListPagination page={page} pageSize={pageSize} total={Number(refunds[0]?.total_count ?? 0)} />
    </>
  );
}
