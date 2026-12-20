"use client";

import { Archive, Pencil } from "lucide-react";
import Link from "next/link";

import { archiveProductAction } from "@/app/admin/actions";
import { StatusBadge as StatusChip } from "@/components/common/page-header";
import { ConfirmSubmitButton } from "@/components/admin/confirm-submit-button";
import { ValidatedForm } from "@/components/admin/validated-form";
import { CopyableText } from "@/components/common/copyable-text";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { formatPrice } from "@/lib/format";

export type AdminProductRow = {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  pricePaise: number;
  stockQuantity: number;
  reservedQuantity: number;
  active: boolean;
};

const productColumns: DataTableColumn<AdminProductRow>[] = [
  { id: "product", header: "Product", sortValue: (product) => product.name, cell: (product) => <><b className="text-primary">{product.name}</b><small className="block text-muted-foreground">{product.sku ?? product.slug}</small></> },
  { id: "price", header: "Price", sortValue: (product) => product.pricePaise, cell: (product) => formatPrice(product.pricePaise) },
  { id: "physical", header: "Physical", sortValue: (product) => product.stockQuantity, cell: (product) => product.stockQuantity },
  { id: "reserved", header: "Reserved", sortValue: (product) => product.reservedQuantity, cell: (product) => product.reservedQuantity },
  { id: "available", header: "Available", sortValue: (product) => product.stockQuantity - product.reservedQuantity, className: "font-bold", cell: (product) => product.stockQuantity - product.reservedQuantity },
  { id: "status", header: "Status", sortValue: (product) => product.active, cell: (product) => <StatusChip value={product.active ? "active" : "archived"} /> },
  {
    id: "actions",
    header: <span className="sr-only">Actions</span>,
    headerClassName: "text-right",
    className: "text-right",
    cell: (product) => (
      <div className="flex justify-end gap-2">
        <Button asChild size="sm" variant="outline"><Link href={`/admin/products/${product.id}/edit`}><Pencil className="size-3" />Edit</Link></Button>
        {product.active && <ValidatedForm validation="empty" action={archiveProductAction.bind(null, product.id)}><ConfirmSubmitButton message={`Archive ${product.name}? It will disappear from the storefront.`}><Archive className="size-3" />Archive</ConfirmSubmitButton></ValidatedForm>}
      </div>
    ),
  },
];

export function ProductsDataTable({ data }: { data: AdminProductRow[] }) {
  return <DataTable caption="Product catalogue" columns={productColumns} data={data} emptyMessage="No products match these filters." getRowId={(row) => row.id} className="min-w-[760px]" />;
}

export type AdminOrderRow = {
  id: string;
  reference: string;
  customerName: string;
  customerPhone: string;
  status: string;
  paymentStatus: string;
  totalPaise: number;
  createdAt: string;
};

const orderColumns: DataTableColumn<AdminOrderRow>[] = [
  { id: "reference", header: "Reference", sortValue: (order) => order.reference, className: "font-black text-primary", cell: (order) => <CopyableText value={order.reference} label="Copy order reference" /> },
  { id: "customer", header: "Customer", sortValue: (order) => order.customerName, cell: (order) => <><b>{order.customerName}</b><small className="block text-muted-foreground">{order.customerPhone}</small></> },
  { id: "order", header: "Order", sortValue: (order) => order.status, cell: (order) => <StatusChip value={order.status} /> },
  { id: "payment", header: "Payment", sortValue: (order) => order.paymentStatus, cell: (order) => <StatusChip value={order.paymentStatus} /> },
  { id: "total", header: "Total", sortValue: (order) => order.totalPaise, className: "font-bold", cell: (order) => formatPrice(order.totalPaise) },
  { id: "date", header: "Date", sortValue: (order) => order.createdAt, cell: (order) => new Date(order.createdAt).toLocaleDateString("en-IN") },
  { id: "actions", header: <span className="sr-only">Actions</span>, cell: (order) => <Button asChild size="sm" variant="outline"><Link href={`/admin/orders/${order.id}`}>View</Link></Button> },
];

export function OrdersDataTable({ data }: { data: AdminOrderRow[] }) {
  return <DataTable caption="Store orders" columns={orderColumns} data={data} emptyMessage="No orders found." getRowId={(row) => row.id} className="min-w-[800px]" />;
}

export type AdminPaymentRow = {
  id: string;
  reference: string;
  razorpayPaymentId: string;
  razorpayOrderId: string;
  paymentMethod: string;
  amountPaise: number;
  refundedAmountPaise: number;
  currency: string;
  status: string;
  requiresReview: boolean;
  reviewReason: string;
  signatureVerifiedAt: string | null;
  createdAt: string;
};

const paymentColumns: DataTableColumn<AdminPaymentRow>[] = [
  { id: "order", header: "Order", className: "font-black", cell: (payment) => <CopyableText value={payment.reference} label="Copy order reference" /> },
  { id: "razorpay", header: "Razorpay IDs", className: "max-w-64 whitespace-normal break-all text-xs", cell: (payment) => <><CopyableText value={payment.razorpayPaymentId} label="Copy payment ID" /><br /><span className="text-muted-foreground"><CopyableText value={payment.razorpayOrderId} label="Copy Razorpay order ID" /></span></> },
  { id: "method", header: "Method", sortValue: (payment) => payment.paymentMethod, className: "capitalize", cell: (payment) => payment.paymentMethod },
  { id: "amount", header: "Amount", sortValue: (payment) => payment.amountPaise, cell: (payment) => `${formatPrice(payment.amountPaise)} ${payment.currency}` },
  { id: "refunded", header: "Refunded", sortValue: (payment) => payment.refundedAmountPaise, cell: (payment) => formatPrice(payment.refundedAmountPaise) },
  { id: "status", header: "Status", sortValue: (payment) => payment.status, cell: (payment) => <><StatusChip value={payment.status} />{payment.requiresReview && <small className="mt-1 block font-bold text-red-700">Review: {payment.reviewReason}</small>}</> },
  { id: "verification", header: "Verification", cell: (payment) => payment.signatureVerifiedAt ? new Date(payment.signatureVerifiedAt).toLocaleString("en-IN") : "Webhook/provider" },
  { id: "created", header: "Created", cell: (payment) => new Date(payment.createdAt).toLocaleString("en-IN") },
];

export function PaymentsDataTable({ data }: { data: AdminPaymentRow[] }) {
  return <DataTable caption="Razorpay payment records" columns={paymentColumns} data={data} emptyMessage="No payment records yet." getRowId={(row) => row.id} className="min-w-[1050px]" />;
}

export type AdminRefundRow = {
  id: string;
  reference: string;
  razorpayPaymentId: string;
  razorpayRefundId: string;
  amountPaise: number;
  status: string;
  providerStatus: string;
  reason: string;
  adminEmail: string;
  createdAt: string;
};

const refundColumns: DataTableColumn<AdminRefundRow>[] = [
  { id: "payment", header: "Order/payment", cell: (refund) => <><b><CopyableText value={refund.reference} label="Copy order reference" /></b><small className="block break-all text-muted-foreground"><CopyableText value={refund.razorpayPaymentId} label="Copy payment ID" /></small></> },
  { id: "refund", header: "Refund ID", className: "break-all text-xs", cell: (refund) => <CopyableText value={refund.razorpayRefundId} label="Copy refund ID" /> },
  { id: "amount", header: "Amount", className: "font-bold", cell: (refund) => formatPrice(refund.amountPaise) },
  { id: "status", header: "Status", cell: (refund) => <><StatusChip value={refund.status} /><small className="block text-muted-foreground">{refund.providerStatus}</small></> },
  { id: "reason", header: "Reason/admin", cell: (refund) => <>{refund.reason}<small className="block text-muted-foreground">{refund.adminEmail}</small></> },
  { id: "created", header: "Created", cell: (refund) => new Date(refund.createdAt).toLocaleString("en-IN") },
];

export function RefundsDataTable({ data }: { data: AdminRefundRow[] }) {
  return <DataTable caption="Refund records" columns={refundColumns} data={data} emptyMessage="No refunds initiated." getRowId={(row) => row.id} className="min-w-[760px]" />;
}

export type InventoryMovementRow = {
  id: string;
  productName: string;
  quantityChange: number;
  previousQuantity: number;
  newQuantity: number;
  reason: string;
  adminEmail: string;
  createdAt: string;
};

const movementColumns: DataTableColumn<InventoryMovementRow>[] = [
  { id: "product", header: "Product", className: "font-bold", cell: (movement) => movement.productName },
  { id: "change", header: "Change", cell: (movement) => <span className={movement.quantityChange > 0 ? "font-black text-green-700" : "font-black text-red-700"}>{movement.quantityChange > 0 ? "+" : ""}{movement.quantityChange}</span> },
  { id: "balance", header: "Before → after", cell: (movement) => `${movement.previousQuantity} → ${movement.newQuantity}` },
  { id: "reason", header: "Reason", cell: (movement) => movement.reason },
  { id: "admin", header: "Admin", cell: (movement) => movement.adminEmail },
  { id: "date", header: "Date", cell: (movement) => new Date(movement.createdAt).toLocaleString("en-IN") },
];

export function InventoryMovementsDataTable({ data }: { data: InventoryMovementRow[] }) {
  return <DataTable caption="Inventory movement history" columns={movementColumns} data={data} emptyMessage="No inventory movements yet." getRowId={(row) => row.id} className="min-w-[700px]" />;
}
