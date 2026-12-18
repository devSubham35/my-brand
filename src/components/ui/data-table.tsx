"use client";

import {
  type ColumnDef,
  type RowData,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import type { ReactNode } from "react";
import { useMemo } from "react";

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const features = tableFeatures({});

export type DataTableColumn<TData extends RowData> = {
  id: string;
  header: ReactNode;
  cell: (row: TData) => ReactNode;
  className?: string;
  headerClassName?: string;
};

type DataTableProps<TData extends RowData> = {
  caption: string;
  columns: DataTableColumn<TData>[];
  data: TData[];
  emptyMessage: string;
  getRowId?: (row: TData, index: number) => string;
  className?: string;
};

export function DataTable<TData extends RowData>({
  caption,
  columns,
  data,
  emptyMessage,
  getRowId,
  className,
}: DataTableProps<TData>) {
  const tableColumns = useMemo<ColumnDef<typeof features, TData>[]>(
    () =>
      columns.map((column) => ({
        id: column.id,
        accessorFn: (row) => row,
        header: () => column.header,
        cell: ({ getValue }) => column.cell(getValue() as TData),
      })),
    [columns],
  );
  const table = useTable({ features, columns: tableColumns, data, getRowId });
  const columnById = useMemo(
    () => new Map(columns.map((column) => [column.id, column])),
    [columns],
  );

  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
      <Table className={cn("text-left", className)}>
        <TableCaption className="sr-only">{caption}</TableCaption>
        <TableHeader className="bg-primary text-xs uppercase tracking-wide text-white/70">
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id} className="hover:bg-primary">
              {group.headers.map((header) => {
                const column = columnById.get(header.column.id);
                return (
                  <TableHead
                    key={header.id}
                    scope="col"
                    className={cn("px-4 text-white/70", column?.headerClassName)}
                  >
                    {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getAllCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn("px-4 py-3", columnById.get(cell.column.id)?.className)}
                  >
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-32 text-center text-muted-foreground">
                {emptyMessage}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
