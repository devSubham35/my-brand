"use client";

import { Eye, Pencil } from "lucide-react";
import { ProductImage } from "@/components/products/product-image";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { orderListHref, productListHref } from "@/lib/admin-list";
import { useState } from "react";

import { OrderStatus } from "@/components/account/order-status";
import { StatusBadge as StatusChip } from "@/components/common/page-header";
import { ProductStatusToggle } from "@/components/admin/product-status-toggle";
import { CopyableText } from "@/components/common/copyable-text";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatPrice } from "@/lib/format";

export type AdminProductRow = {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  imageId: string | null;
  pricePaise: number;
  compareAtPricePaise: number | null;
  stockQuantity: number;
  reservedQuantity: number;
  active: boolean;
};

function ProductImagePreview({ imageId, name }: Pick<AdminProductRow, "imageId" | "name">) {
  const [failedId, setFailedId] = useState<string | null>(null);
  if (!imageId || failedId === imageId) {
    return (
      <span className="grid size-11 place-items-center rounded-md border border-dashed border-primary/15 text-muted-foreground">
        <ProductImage src="" alt={name} width={40} height={40} className="size-10 rounded-md" />
      </span>
    );
  }

  const src = `/api/admin/product-images/${imageId}`;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={`Preview image of ${name}`}
          className="grid size-11 cursor-zoom-in place-items-center rounded-md border border-primary/10 bg-muted/30 p-0.5 hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Image src={`${src}?variant=table`} alt="" width={40} height={40} className="size-10 object-contain" unoptimized onError={() => setFailedId(imageId)} />
        </button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle className="pr-8">{name}</DialogTitle>
        <div className="relative h-[min(70dvh,32rem)] overflow-hidden rounded-lg bg-muted/30">
          <ProductImage src={src} alt={`${name} product image`} fill className="object-contain" unoptimized />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function EditProductLink({ id, disabled }: { id: string; disabled: boolean }) {
  const params = useSearchParams();
  const content = <><Pencil className="size-3.5" aria-hidden />Edit</>;
  return (
    <Button
      asChild={!disabled}
      disabled={disabled || undefined}
      size="sm"
      variant="outline"
      className="h-8 gap-1.5 border bg-white px-2.5 text-xs font-medium transition-colors duration-150 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-800 active:translate-y-0 active:bg-orange-100 motion-reduce:transition-none"
    >
      {disabled ? content : <Link href={productListHref(params, { edit: id })}>{content}</Link>}
    </Button>
  );
}

const productColumns = (
  pendingIds: ReadonlySet<string>,
  onPendingChange: (id: string, pending: boolean) => void,
): DataTableColumn<AdminProductRow>[] => [
  {
    id: "image",
    header: "Image",
    headerClassName: "w-20",
    cell: (product) => <ProductImagePreview key={product.imageId} imageId={product.imageId} name={product.name} />,
  },
  {
    id: "product",
    header: "Product",
    sortValue: (product) => product.name,
    className: "min-w-60",
    cell: (product) => (
      <div className="max-w-sm wrap-anywhere">
        <b className="text-primary">{product.name}</b>
        <small className="flex text-muted-foreground [&_button]:size-6">
          <CopyableText
            value={product.sku ?? product.slug}
            label={`Copy ${product.sku ? "SKU" : "slug"} for ${product.name}`}
          />
        </small>
      </div>
    ),
  },
  { id: "price", header: "Price", sortValue: (product) => product.pricePaise, cell: (product) => <span className="flex items-baseline gap-2"><strong>{formatPrice(product.pricePaise)}</strong>{product.compareAtPricePaise !== null && <del className="text-xs text-muted-foreground">{formatPrice(product.compareAtPricePaise)}</del>}</span> },
  { id: "physical", header: "Physical", sortValue: (product) => product.stockQuantity, cell: (product) => product.stockQuantity },
  { id: "reserved", header: "Reserved", sortValue: (product) => product.reservedQuantity, cell: (product) => product.reservedQuantity },
  { id: "available", header: "Available", sortValue: (product) => product.stockQuantity - product.reservedQuantity, className: "font-bold", cell: (product) => product.stockQuantity - product.reservedQuantity },
  {
    id: "stockStatus",
    header: "Stock status",
    className: "whitespace-nowrap",
    sortValue: (product) => product.stockQuantity - product.reservedQuantity,
    cell: (product) => {
      const inStock = product.stockQuantity - product.reservedQuantity > 0;
      return (
        <span className={inStock
          ? "inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-800"
          : "inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-2 py-1 text-xs font-bold text-red-700"
        }>
          <span className={inStock ? "size-1.5 rounded-full bg-emerald-500" : "size-1.5 rounded-full bg-red-500"} aria-hidden="true" />
          {inStock ? "In stock" : "Out of stock"}
        </span>
      );
    },
  },
  { id: "status", header: "Status", sortValue: (product) => product.active, cell: (product) => <ProductStatusToggle productId={product.id} productName={product.name} initialActive={product.active} onPendingChange={onPendingChange} /> },
  {
    id: "actions",
    header: <span className="sr-only">Actions</span>,
    headerClassName: "text-right",
    className: "text-right",
    cell: (product) => (
      <div className="flex justify-end gap-2">
        <EditProductLink id={product.id} disabled={pendingIds.has(product.id)} />
      </div>
    ),
  },
];

export function ProductsDataTable({ data }: { data: AdminProductRow[] }) {
  const [pendingIds, setPendingIds] = useState(() => new Set<string>());
  const columns = productColumns(pendingIds, (id, pending) => {
    setPendingIds((current) => {
      const next = new Set(current);
      if (pending) next.add(id);
      else next.delete(id);
      return next;
    });
  });
  return <DataTable caption="Product catalogue" columns={columns} data={data} emptyMessage="No products match these filters." getRowId={(row) => row.id} minWidth={960} />;
}

export type AdminOrderRow = {
  id: string;
  reference: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  status: string;
  paymentStatus: string;
  totalPaise: number;
  createdAt: string;
};

function ViewOrderLink({ order }: { order: AdminOrderRow }) {
  const params = useSearchParams();
  return (
    <Button asChild size="sm" variant="outline" className="h-8 min-h-8 gap-1.5 border px-3 text-xs">
      <Link href={orderListHref(params, order.id)} prefetch={false} scroll={false} aria-label={`View order ${order.reference}`}>
        <Eye className="size-3.5" aria-hidden /> View
      </Link>
    </Button>
  );
}

const orderDate = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" });
const orderTime = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", timeStyle: "short", hour12: true });

const orderColumns: DataTableColumn<AdminOrderRow>[] = [
  {
    id: "reference", header: "Order ID", sortValue: (order) => order.reference,
    className: "font-black text-primary whitespace-nowrap",
    cell: ({ reference }) => (
      <CopyableText
        value={reference}
        displayValue={reference.length > 12 ? `${reference.slice(0, 7)}…${reference.slice(-4)}` : undefined}
        label="Copy order ID"
      />
    ),
  },
  {
    id: "customer", header: "Customer", sortValue: (order) => order.customerName,
    cell: (order) => (
      <div className="max-w-72 whitespace-normal">
        <b>{order.customerName}</b>
        <small className="block text-muted-foreground">{order.customerPhone}</small>
      </div>
    ),
  },
  {
    id: "email", header: "Email", sortValue: (order) => order.customerEmail,
    cell: (order) => (
      <div className="min-w-44 max-w-72 text-xs whitespace-normal">
        <CopyableText value={order.customerEmail} label="Copy customer email" />
      </div>
    ),
  },
  {
    id: "date", header: "Order date & time", sortValue: (order) => order.createdAt,
    cell: ({ createdAt }) => {
      const placed = new Date(createdAt);
      return (
        <time dateTime={createdAt} className="whitespace-nowrap tabular-nums">
          {orderDate.format(placed)}
          <small className="block text-muted-foreground">{orderTime.format(placed)} IST</small>
        </time>
      );
    },
  },
  { id: "total", header: "Total", sortValue: (order) => order.totalPaise, className: "font-bold", cell: (order) => formatPrice(order.totalPaise) },
  { id: "order", header: "Order status", className: "whitespace-nowrap", sortValue: (order) => order.status, cell: (order) => <OrderStatus value={order.status} /> },
  { id: "payment", header: "Payment status", className: "whitespace-nowrap", sortValue: (order) => order.paymentStatus, cell: (order) => <OrderStatus value={order.paymentStatus} /> },
  { id: "actions", header: "Action", cell: (order) => <ViewOrderLink order={order} /> },
];

export function OrdersDataTable({ data }: { data: AdminOrderRow[] }) {
  return <DataTable caption="Store orders" columns={orderColumns} data={data} emptyMessage="No orders found." getRowId={(row) => row.id} minWidth={800} />;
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
  { id: "status", header: "Status", sortValue: (payment) => payment.status, cell: (payment) => <><OrderStatus value={payment.status} />{payment.requiresReview && <small className="mt-1 block font-bold text-red-700">Review: {payment.reviewReason}</small>}</> },
  { id: "verification", header: "Verification", cell: (payment) => payment.signatureVerifiedAt ? new Date(payment.signatureVerifiedAt).toLocaleString("en-IN") : "Webhook/provider" },
  { id: "created", header: "Created", cell: (payment) => new Date(payment.createdAt).toLocaleString("en-IN") },
];

export function PaymentsDataTable({ data }: { data: AdminPaymentRow[] }) {
  return <DataTable caption="Razorpay payment records" columns={paymentColumns} data={data} emptyMessage="No payment records yet." getRowId={(row) => row.id} minWidth={1050} />;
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
  return <DataTable caption="Refund records" columns={refundColumns} data={data} emptyMessage="No refunds initiated." getRowId={(row) => row.id} minWidth={760} />;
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
  return <DataTable caption="Inventory movement history" columns={movementColumns} data={data} emptyMessage="No inventory movements yet." getRowId={(row) => row.id} minWidth={700} />;
}
