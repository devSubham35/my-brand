"use client";

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  SearchX,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fragment, useTransition, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export type CommonTanstackTableProps<TData> = {
  columns: ColumnDef<TData, unknown>[];
  data: TData[];
  caption: string;
  emptyMessage?: string;
  getRowId?: (row: TData, index: number) => string;
  minWidth?: number;
  renderExpanded?: (row: TData) => ReactNode;
};

export function CommonTanstackTable<TData>({
  columns,
  data,
  caption,
  emptyMessage = "No data found.",
  getRowId,
  minWidth = 760,
  renderExpanded,
}: CommonTanstackTableProps<TData>) {
  const router = useRouter();
  const [sortingPending, startSorting] = useTransition();
  const path = usePathname();
  const params = useSearchParams();
  const column = params.get("column");
  const sorting: SortingState = column ? [{ id: column.replace(/^-/, ""), desc: column.startsWith("-") }] : [];
  // TanStack Table exposes closures that the React compiler must not memoize.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    getRowId,
    state: { sorting },
    manualPagination: true,
    manualSorting: true,
    getRowCanExpand: () => !!renderExpanded,
    enableMultiSort: false,
    onSortingChange: update => {
      const [next] = typeof update === "function" ? update(sorting) : update;
      const query = new URLSearchParams(params);
      query.delete("page");
      if (next) query.set("column", (next.desc ? "-" : "") + next.id);
      else query.delete("column");
      startSorting(() => router.replace(query.size ? path + "?" + query : path, { scroll: false }));
    },
    getCoreRowModel: getCoreRowModel(),
  });
  const rows = table.getRowModel().rows;
  return (
    <section className="admin-table-panel min-w-0 overflow-hidden rounded-xl border border-border bg-white shadow-sm">
      <div className={cn("h-full overflow-auto", !rows.length && "flex flex-col")}>
        <table aria-busy={sortingPending} className="w-full border-collapse text-left text-sm" style={{ minWidth }}>
          <caption className="sr-only">{caption}</caption>
          <thead className="sticky top-0 z-10 bg-[#eef1e9] text-[0.72rem] uppercase tracking-[0.08em] text-primary/65">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id} className="border-b border-border">
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  const canSort = header.column.getCanSort();
                  return (
                    <th key={header.id} scope="col" className={cn("h-11 whitespace-nowrap px-4 font-black", (header.column.columnDef.meta as { headerClassName?: string } | undefined)?.headerClassName)}>
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1.5 rounded-md py-1 text-left hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sorted === "asc" ? <ArrowUp className="size-3.5" /> : sorted === "desc" ? <ArrowDown className="size-3.5" /> : <ArrowUpDown className="size-3.5 opacity-45" />}
                        </button>
                      ) : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.map((row) => (
              <Fragment key={row.id}>
                <tr className="border-b border-border/70 bg-white transition-colors last:border-b-0 hover:bg-muted/45">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className={cn("px-4 py-3 align-middle text-[#33413a]", (cell.column.columnDef.meta as { className?: string } | undefined)?.className)}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
                {renderExpanded && row.getIsExpanded() && (
                  <tr className="border-b border-border/70 bg-muted/30">
                    <td colSpan={columns.length}>{renderExpanded(row.original)}</td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
        {!rows.length && (
          <div role="status" className="sticky left-0 flex w-full flex-1 flex-col items-center justify-center gap-3 px-5 text-center text-lg font-medium text-primary">
            <SearchX className="size-8 text-muted-foreground" aria-hidden />
            {emptyMessage}
          </div>
        )}
      </div>
    </section>
  );
}
