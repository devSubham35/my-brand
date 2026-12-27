import Link from "next/link";
import { CircleCheck, CircleX, Clock3, MessageSquareText } from "lucide-react";
import { ReviewInbox, type Review } from "@/components/admin/review-inbox";
import { pool } from "@/db";
import { Notice, PageHeader } from "@/components/common/page-header";
import { AdminLinkProgress, ListPagination } from "@/components/admin/list-controls";
import { adminPageSizes, listPage, listPageSize } from "@/lib/admin-list";
import { requireAdminPage } from "@/server/admin/auth";

export const metadata = { title: "Reviews" };
const tabs = [
  { value: "pending", icon: Clock3, tone: "bg-amber-100 text-amber-900" },
  { value: "published", icon: CircleCheck, tone: "bg-emerald-100 text-emerald-900" },
  { value: "rejected", icon: CircleX, tone: "bg-rose-100 text-rose-900" },
] as const;
type Status = typeof tabs[number]["value"];
export default async function ReviewsPage({ searchParams }: {
  searchParams: Promise<{ status?: string; error?: string; page?: string; pageSize?: string }>;
}) {
  await requireAdminPage();
  const query = await searchParams;
  const status = tabs.find(tab => tab.value === query.status)?.value ?? "pending";
  const size = listPageSize(query.pageSize);
  const { rows: counts } = await pool.query<{ status: Status; count: number }>(
    "SELECT status, count(*)::int AS count FROM reviews GROUP BY status",
  );
  const countFor = (value: Status) => counts.find(row => row.status === value)?.count ?? 0;
  const total = countFor(status);
  const page = Math.min(listPage(query.page), Math.max(1, Math.ceil(total / size)));
  const { rows } = await pool.query<Review>(
    `SELECT r.id, r.rating, r.comment, c.name, p.name AS product, r.revision, r.rejection_reason,
            cardinality(r.photos) AS photo_count, r.updated_at
     FROM reviews r JOIN customers c ON c.id = r.customer_id JOIN products p ON p.id = r.product_id
     WHERE r.status = $1 ORDER BY r.updated_at, r.id LIMIT $2 OFFSET $3`, [status, size, (page - 1) * size],
  );
  const paginate = total > adminPageSizes[0];
  return <>
    <PageHeader title="Reviews" />
    <Notice error={query.error} />
    <ReviewInbox key={`${status}-${page}-${size}`} reviews={rows} status={status}
      pagination={paginate && <ListPagination page={page} pageSize={size} total={total} />}>
      <nav aria-label="Review status" className="flex gap-2 overflow-x-auto border-b px-3 @lg:gap-6 @lg:px-6">
        {tabs.map(({ value, icon: Icon, tone }) => (
          <Link key={value} href={`/admin/reviews?status=${value}&pageSize=${size}`}
            aria-current={status === value ? "page" : undefined}
            className="flex shrink-0 items-center gap-1 border-b-[3px] border-transparent py-4 text-xs font-bold text-muted-foreground capitalize hover:text-primary aria-[current=page]:border-orange-500 aria-[current=page]:text-primary @lg:gap-2 @lg:text-sm">
            <Icon className="hidden size-4 @lg:block" aria-hidden />{value}
            <span className={`rounded-md px-1.5 py-0.5 text-xs tabular-nums ${tone}`}>{countFor(value)}</span>
            <AdminLinkProgress />
          </Link>
        ))}
      </nav>
      {!rows.length && <div className="grid justify-items-center gap-3 px-4 py-16">
        <MessageSquareText className="size-10 rounded-xl bg-orange-100 p-2 text-orange-800" aria-hidden />
        <p className="text-sm font-bold">No {status} reviews</p>
      </div>}
    </ReviewInbox>
  </>;
}
