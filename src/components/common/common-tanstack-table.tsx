"use client";

import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  SearchX,
} from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

export type CommonTanstackTableProps<TData> = {
  columns: ColumnDef<TData, unknown>[];
  data: TData[];
  caption: string;
  emptyMessage?: string;
  getRowId?: (row: TData, index: number) => string;
  minWidth?: number;
  pageSize?: number;
  rowsPerPageOptions?: number[];
  showPagination?: boolean;
  className?: string;
};

const pageButtonClass =
  "grid size-9 place-items-center rounded-lg border border-border bg-white text-primary transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-35";

export function CommonTanstackTable<TData>({
  columns,
  data,
  caption,
  emptyMessage = "No data found.",
  getRowId,
  minWidth = 760,
  pageSize = 10,
  rowsPerPageOptions = [10, 20, 50],
  showPagination = data.length > pageSize,
  className,
}: CommonTanstackTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  // TanStack Table exposes closures that the React compiler must not memoize.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    getRowId,
    state: { sorting },
    initialState: { pagination: { pageIndex: 0, pageSize } },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  const page = table.getState().pagination.pageIndex + 1;
  const pages = Math.max(1, table.getPageCount());

  return (
    <section className={cn("min-w-0 overflow-hidden rounded-xl border border-border bg-white shadow-sm", className)}>
      <div className="themed-table-scrollbar max-h-[min(68vh,48rem)] overflow-auto">
        <table className="w-full border-collapse text-left text-sm" style={{ minWidth }}>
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
            {table.getRowModel().rows.length ? table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="border-b border-border/70 bg-white transition-colors last:border-b-0 hover:bg-muted/45">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className={cn("px-4 py-3 align-middle text-[#33413a]", (cell.column.columnDef.meta as { className?: string } | undefined)?.className)}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            )) : (
              <tr>
                <td colSpan={columns.length} className="h-40 text-center text-muted-foreground">
                  <SearchX className="mx-auto mb-2 size-5" />{emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {showPagination && (
        <div className="flex flex-col gap-3 border-t border-border bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="font-bold text-primary">Total: {data.length.toLocaleString()}</span>
            <span aria-hidden="true" className="h-4 border-l border-border" />
            <label htmlFor={`${caption.replace(/\s+/g, "-").toLowerCase()}-rows`}>Rows</label>
            <select
              id={`${caption.replace(/\s+/g, "-").toLowerCase()}-rows`}
              value={table.getState().pagination.pageSize}
              onChange={(event) => table.setPageSize(Number(event.target.value))}
              className="h-9 rounded-lg border border-border bg-white px-2 text-primary"
            >
              {rowsPerPageOptions.map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" className={pageButtonClass} onClick={() => table.firstPage()} disabled={!table.getCanPreviousPage()} aria-label="First page"><ChevronsLeft className="size-4" /></button>
            <button type="button" className={pageButtonClass} onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label="Previous page"><ChevronLeft className="size-4" /></button>
            <span className="px-2 text-sm text-muted-foreground">Page {page} of {pages}</span>
            <button type="button" className={pageButtonClass} onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label="Next page"><ChevronRight className="size-4" /></button>
            <button type="button" className={pageButtonClass} onClick={() => table.lastPage()} disabled={!table.getCanNextPage()} aria-label="Last page"><ChevronsRight className="size-4" /></button>
          </div>
        </div>
      )}
    </section>
  );
}
