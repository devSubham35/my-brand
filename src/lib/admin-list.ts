export const adminPageSizes = [5, 10, 20, 50] as const;
export const adminPageSize = 10;

export function listPageSize(value: unknown) {
  return adminPageSizes.find(size => String(size) === value) ?? adminPageSize;
}

export function listPage(value: unknown) {
  return typeof value === "string" && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;
}

export function listSearch(value: unknown) {
  return typeof value === "string" ? value.trim().slice(0, 120) : "";
}

export type FilterField = {
  iconSet?: "payment" | "order" | "sort" | "method" | "verification" | "product" | "refund" | "category";
  name: string;
  label: string;
  options: readonly (readonly [string, string])[];
};

export const paymentFilter: FilterField = {
  name: "payment", label: "Payment status", iconSet: "payment",
  options: [["all", "All payments"], ["pending", "Pending"], ["paid", "Paid"], ["failed", "Failed"], ["refunded", "Refunded"]],
};

export const orderFilters: FilterField[] = [
  { name: "status", label: "Order status", iconSet: "order", options: [
    ["all", "All orders"], ["pending_payment", "Pending payment"], ["confirmed", "Confirmed"],
    ["processing", "Processing"], ["packed", "Packed"], ["shipped", "Shipped"],
    ["delivered", "Delivered"], ["cancelled", "Cancelled"], ["expired", "Expired"],
  ] },
  paymentFilter,
  { name: "sort", label: "Sort order", iconSet: "sort", options: [["newest", "Newest first"], ["oldest", "Oldest first"]] },
];

export const productFilters: FilterField[] = [
  { name: "status", label: "Status", iconSet: "product", options: [
    ["all", "All"], ["in_stock", "In stock"], ["out_of_stock", "Out of stock"], ["active", "Active"], ["inactive", "Inactive"],
  ] },
];

export const refundFilters: FilterField[] = [
  { name: "status", label: "Refund status", iconSet: "refund", options: [
    ["all", "All refunds"], ["pending", "Pending"], ["processed", "Processed"], ["failed", "Failed"],
  ] },
];

export function filterValue(field: FilterField, value: unknown) {
  return field.options.find(([id]) => id === value)?.[0] ?? field.options[0][0];
}

export function orderDateRange(from: unknown, to: unknown) {
  function valid(value: unknown): value is string {
    if (typeof value !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value);
    return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value);
  }
  return valid(from) && valid(to) && from <= to ? { from, to } : undefined;
}

export function orderListHref(params: URLSearchParams, orderId?: string) {
  const next = new URLSearchParams();
  for (const key of ["q", "status", "payment", "sort", "column", "page", "pageSize", "from", "to"]) {
    const value = params.get(key);
    if (value) next.set(key, value);
  }
  if (orderId) next.set("order", orderId);
  return next.size ? "/admin/orders?" + next : "/admin/orders";
}

export function productListHref(params: URLSearchParams, drawer?: { create: string } | { edit: string }) {
  const next = new URLSearchParams(params);
  for (const key of ["edit", "create", "error", "saved"]) next.delete(key);
  if (drawer) {
    if ("edit" in drawer) next.set("edit", drawer.edit);
    else next.set("create", drawer.create);
  }
  return next.size ? "/admin/products?" + next : "/admin/products";
}
