import { ListFilters, ListPagination } from "@/components/admin/list-controls";
import { listPage, listPageSize, listSearch } from "@/lib/admin-list";

import { PageHeader } from "@/components/common/page-header";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdminPage } from "@/server/admin/auth";
import { listAuditActions, listAuditLogs } from "@/server/admin/service";

const categories = [
  ["admin", "Admin access"],
  ["product", "Products"],
  ["inventory", "Inventory"],
  ["order", "Orders"],
  ["payment", "Payments"],
  ["refund", "Refunds"],
  ["settings", "Settings"],
] as const;
const timestamp = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const all = "all";

export default async function AuditLogsPage({ searchParams }: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireAdminPage();
  const query = await searchParams;
  const category = categories.find(([value]) => value === query.category)?.[0] ?? "";
  const action = typeof query.action === "string" && query.action !== all ? query.action.trim().slice(0, 100) : "";
  const search = listSearch(query.q);
  const page = listPage(query.page);
  const pageSize = listPageSize(query.pageSize);
  const offset = (page - 1) * pageSize;
  const [actions, entries] = await Promise.all([
    listAuditActions(),
    listAuditLogs({ category, action, search, limit: pageSize, offset }),
  ]);

  return (
    <>
      <PageHeader title="Audit logs" />
      <ListFilters label="Search logs" placeholder="Admin email, action or record ID" fields={[
        { name: "category", label: "Category", iconSet: "category", options: [["all", "All categories"], ...categories] },
        { name: "action", label: "Action", options: [["all", "All actions"], ...actions.map(value => [value, value] as const)] },
      ]} />

      <div className="admin-table-panel overflow-hidden rounded-2xl border border-border bg-card">
        <Table className="min-w-[46rem]">
          <caption className="sr-only">Read-only admin audit history</caption>
          <TableHeader>
            <TableRow>
              <TableHead scope="col" className="px-4">Action</TableHead>
              <TableHead scope="col" className="px-4">Record</TableHead>
              <TableHead scope="col" className="px-4">Administrator</TableHead>
              <TableHead scope="col" className="px-4">Date (IST)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell className="px-4 py-3 font-bold text-primary">{entry.action}</TableCell>
                <TableCell className="px-4 py-3">
                  <span className="capitalize">{entry.entity_type.replaceAll("_", " ")}</span>
                  <small className="block text-muted-foreground">{entry.entity_id}</small>
                </TableCell>
                <TableCell className="px-4 py-3">{entry.admin_email}</TableCell>
                <TableCell className="px-4 py-3"><time dateTime={entry.created_at.toISOString()}>{timestamp.format(entry.created_at)}</time></TableCell>
              </TableRow>
            ))}
            {!entries.length && (
              <TableRow><TableCell colSpan={4} className="px-4 py-10 text-center text-muted-foreground">No audit logs match these filters.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <ListPagination page={page} pageSize={pageSize} total={entries[0]?.total_count ?? 0} />
    </>
  );
}
