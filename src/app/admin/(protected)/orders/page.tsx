import { OrderDetails } from "@/features/admin/orders/components/order-details";
import { ListFilters, ListPagination } from "@/components/admin/list-controls";
import { filterValue, listPage, listPageSize, listSearch, orderDateRange, orderFilters } from "@/lib/admin-list";

import { OrdersDataTable } from "@/features/admin/orders/components/orders-table";
import { Notice } from "@/components/common/page-header";
import { requireAdminPage } from "@/server/admin/auth";
import { listOrders } from "@/server/admin/service";

export const dynamic = "force-dynamic";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ order?: string; column?: string; q?: string; status?: string; payment?: string; from?: string; to?: string; sort?: "oldest" | "newest"; page?: string; pageSize?: string; error?: string; saved?: string }> }) {
  await requireAdminPage();
  const query = await searchParams;
  const page = listPage(query.page);
  const pageSize = listPageSize(query.pageSize);
  const result = await listOrders({
    range: orderDateRange(query.from, query.to),
    column: query.column, search: listSearch(query.q), status: filterValue(orderFilters[0], query.status),
    payment: filterValue(orderFilters[1], query.payment), sort: query.sort === "oldest" ? "oldest" : "newest", page, pageSize,
  });
  return <><Notice error={query.error} saved={query.saved} />
    <ListFilters label="Search orders" placeholder="Order ID, name, email or phone" fields={orderFilters} dateRange
      quickTabs={{ title: "Orders", field: "status", values: result.quickStatuses }} />
    <OrdersDataTable data={result.rows.map((order) => ({ id: order.id, reference: order.reference, customerName: order.customer_name, customerEmail: order.customer_email, customerPhone: order.customer_phone, status: order.status, paymentStatus: order.payment_status, totalPaise: order.total_paise, createdAt: order.created_at.toISOString() }))} />
    <ListPagination page={page} pageSize={pageSize} total={result.rows[0]?.total_count ?? 0} />
    {query.order && <OrderDetails key={query.order} id={query.order} query={query} />}
  </>;
}
