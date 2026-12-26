"use client";

import type { ColumnDef, Row, RowData } from "@tanstack/react-table";
import type { ReactNode } from "react";
import { useMemo } from "react";

import { CommonTanstackTable } from "@/components/common/common-tanstack-table";

export type DataTableColumn<TData extends RowData> = {
  id: string;
  header: ReactNode;
  cell: (row: TData, tableRow: Row<TData>) => ReactNode;
  sortValue?: (row: TData) => string | number | boolean;
  className?: string;
  headerClassName?: string;
};

type DataTableProps<TData extends RowData> = {
  caption: string;
  columns: DataTableColumn<TData>[];
  data: TData[];
  emptyMessage: string;
  getRowId?: (row: TData, index: number) => string;
  minWidth?: number;
  renderExpanded?: (row: TData) => ReactNode;
};

export function DataTable<TData extends RowData>({
  caption,
  columns,
  data,
  emptyMessage,
  getRowId,
  minWidth,
  renderExpanded,
}: DataTableProps<TData>) {
  const tableColumns = useMemo<ColumnDef<TData, unknown>[]>(
    () =>
      columns.map((column) => ({
        id: column.id,
        accessorFn: column.sortValue ?? ((row) => row),
        header: () => column.header,
        cell: ({ row }) => column.cell(row.original, row),
        enableSorting: Boolean(column.sortValue),
        meta: { className: column.className, headerClassName: column.headerClassName },
      })),
    [columns],
  );
  return <CommonTanstackTable caption={caption} columns={tableColumns} data={data} emptyMessage={emptyMessage} getRowId={getRowId} minWidth={minWidth} renderExpanded={renderExpanded} />;
}
