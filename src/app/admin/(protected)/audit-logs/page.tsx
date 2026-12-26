import Link from "next/link";

import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireAdminPage } from "@/server/admin/auth";
import { listAuditActions, listAuditLogs } from "@/server/admin/service";

const categories = [
  ["product", "Products"],
  ["inventory", "Inventory"],
  ["order", "Orders"],
  ["payment", "Payments"],
  ["refund", "Refunds"],
  ["settings", "Settings"],
] as const;
const pageSize = 25;
const timestamp = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
const selectClassName = "w-full bg-card data-[size=default]:h-11 [&_[data-slot=select-value]]:truncate";
const all = "all";

export default async function AuditLogsPage({ searchParams }: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireAdminPage();
  const query = await searchParams;
  const category = categories.find(([value]) => value === query.category)?.[0] ?? "";
  const action = typeof query.action === "string" && query.action !== all ? query.action.trim().slice(0, 100) : "";
  const search = typeof query.q === "string" ? query.q.trim().slice(0, 120) : "";
  const requestedPage = typeof query.page === "string" ? Number(query.page) : 1;
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 1_000_000 ? requestedPage : 1;
  const offset = (page - 1) * pageSize;
  const [actions, logs] = await Promise.all([
    listAuditActions(),
    listAuditLogs({ category, action, search, limit: pageSize + 1, offset }),
  ]);
  const entries = logs.slice(0, pageSize);
  const hasNextPage = logs.length > pageSize;

  function pageHref(nextPage: number) {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (action) params.set("action", action);
    if (search) params.set("q", search);
    if (nextPage > 1) params.set("page", String(nextPage));
    return params.size ? `/admin/audit-logs?${params}` : "/admin/audit-logs";
  }

  return (
    <>
      <PageHeader title="Audit logs" />
      <form key={JSON.stringify([category, action, search])} action="/admin/audit-logs" aria-label="Audit log filters" className="mb-5 flex flex-wrap items-end gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex min-w-44 flex-1 flex-col gap-2">
          <Label htmlFor="audit-search">Search logs</Label>
          <Input id="audit-search" name="q" type="search" maxLength={120} defaultValue={search} placeholder="Admin email, action, or record ID" className="h-11" />
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-40">
          <Label htmlFor="audit-category">Category</Label>
          <Select name="category" defaultValue={category || all}>
            <SelectTrigger id="audit-category" className={selectClassName}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              <SelectItem value={all}>All categories</SelectItem>
              {categories.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-56">
          <Label htmlFor="audit-action">Action</Label>
          <Select name="action" defaultValue={action || all}>
            <SelectTrigger id="audit-action" className={selectClassName}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              <SelectItem value={all}>All actions</SelectItem>
              {action && !actions.includes(action) && <SelectItem value={action}>{action}</SelectItem>}
              {actions.map((value) => <SelectItem key={value} value={value}>{value}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" variant="lime">Apply filters</Button>
        {(category || action || search) && <Button asChild variant="outline"><Link href="/admin/audit-logs">Reset filters</Link></Button>}
      </form>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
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
      {(page > 1 || hasNextPage) && (
        <nav aria-label="Audit log pagination" className="mt-4 flex flex-wrap items-center gap-2">
          {page > 1 && <Button asChild variant="outline" size="sm"><Link href={pageHref(page - 1)}>Previous</Link></Button>}
          <span className="px-2 text-sm text-muted-foreground">Page {page}</span>
          {hasNextPage && <Button asChild variant="outline" size="sm"><Link href={pageHref(page + 1)}>Next</Link></Button>}
        </nav>
      )}
    </>
  );
}
