"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { orderListHref } from "@/lib/admin-list";
import { z } from "zod";

import { parseProductFormData } from "@/server/admin/product-form";
import { requireAdmin } from "@/server/admin/auth";
import { PRODUCTS_CACHE_TAG } from "@/data/cache-tags";
import { shippingRupeesSchema } from "@/lib/admin-form-schemas";
import { initiateRefund, refundInputSchema } from "@/server/admin/refund-service";
import {
  AdminServiceError,
  adjustInventory,
  inventoryAdjustmentSchema,
  saveProduct,
  setProductActive,
  settingsInputSchema,
  updateOrderStatus,
  updateStoreSettings,
} from "@/server/admin/service";

function value(formData: FormData, name: string): FormDataEntryValue | null {
  return formData.get(name);
}

function errorMessage(error: unknown): string {
  if (error instanceof AdminServiceError) return error.message;
  if (error instanceof z.ZodError) return "Please correct the invalid form fields.";
  return "The change could not be saved.";
}

function withMessage(path: string, key: "error" | "saved", message: string): string {
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${key}=${encodeURIComponent(message)}`;
}

export async function saveProductAction(productId: string | undefined, formData: FormData) {
  const admin = await requireAdmin();
  let destination = productId ? `/admin/products?edit=${encodeURIComponent(productId)}` : "/admin/products?create=1";
  try {
    const input = parseProductFormData(formData);
    const savedId = await saveProduct(admin, input, productId);
    updateTag(PRODUCTS_CACHE_TAG);
    revalidatePath("/admin/products");
    revalidatePath("/products");
    destination = `/admin/products?edit=${encodeURIComponent(savedId)}`;
  } catch (error: unknown) {
    redirect(withMessage(destination, "error", errorMessage(error)));
  }
  redirect(withMessage(destination, "saved", "Product saved."));
}

export type UpdateProductActiveResult = { ok: true } | { ok: false; message: string };

export async function updateProductActiveAction(productId: string, active: boolean): Promise<UpdateProductActiveResult> {
  const admin = await requireAdmin();
  try {
    await setProductActive(admin, z.uuid().parse(productId), z.boolean().parse(active));
    updateTag(PRODUCTS_CACHE_TAG);
    revalidatePath("/admin/products");
    revalidatePath("/products");
    revalidatePath("/");
    return { ok: true };
  } catch (error: unknown) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function adjustInventoryAction(formData: FormData) {
  const admin = await requireAdmin();
  try {
    const input = inventoryAdjustmentSchema.parse({
      productId: value(formData, "productId"),
      quantityChange: value(formData, "quantityChange"),
      reason: value(formData, "reason"),
    });
    await adjustInventory(admin, input);
    updateTag(PRODUCTS_CACHE_TAG);
    revalidatePath("/admin/inventory");
    revalidatePath("/products");
  } catch (error: unknown) {
    redirect(withMessage("/admin/inventory", "error", errorMessage(error)));
  }
  redirect(withMessage("/admin/inventory", "saved", "Inventory adjusted."));
}

export async function updateOrderStatusAction(orderId: string, listQuery: string, current: string, formData: FormData) {
  const admin = await requireAdmin();
  const destination = orderListHref(new URLSearchParams(listQuery), orderId);
  try {
    await updateOrderStatus(
      admin,
      z.uuid().parse(orderId),
      current,
      z.enum(["confirmed", "processing", "packed", "shipped", "delivered", "cancelled"]).parse(value(formData, "status")),
      z.string().trim().max(500).parse(String(value(formData, "reason") ?? "")),
    );
    revalidatePath("/admin/orders");
  } catch (error: unknown) {
    redirect(withMessage(destination, "error", errorMessage(error)), RedirectType.replace);
  }
  redirect(withMessage(destination, "saved", "Order status updated."), RedirectType.replace);
}

export async function updateSettingsAction(formData: FormData) {
  const admin = await requireAdmin();
  try {
    const input = settingsInputSchema.parse({
      storeName: value(formData, "storeName"), contactInformation: value(formData, "contactInformation"),
      supportEmail: value(formData, "supportEmail"), supportPhone: value(formData, "supportPhone"),
      supportHours: value(formData, "supportHours"), supportInstructions: value(formData, "supportInstructions"),
      defaultShippingPaise: Math.round(shippingRupeesSchema.parse(value(formData, "defaultShippingRupees")) * 100),
      freeShippingThresholdPaise: Math.round(shippingRupeesSchema.parse(value(formData, "freeShippingThresholdRupees")) * 100),
      lowStockThreshold: value(formData, "lowStockThreshold"), announcement: value(formData, "announcement"),
    });
    await updateStoreSettings(admin, input);
    revalidatePath("/admin/settings");
    revalidatePath("/contact");
  } catch (error: unknown) {
    redirect(withMessage("/admin/settings", "error", errorMessage(error)));
  }
  redirect(withMessage("/admin/settings", "saved", "Store settings saved."));
}

export async function initiateRefundAction(formData: FormData) {
  const admin = await requireAdmin();
  try {
    const input = refundInputSchema.parse({
      paymentId: value(formData, "paymentId"), amountPaise: value(formData, "amountPaise"),
      reason: value(formData, "reason"), confirmation: value(formData, "confirmation"),
      idempotencyKey: value(formData, "idempotencyKey"),
    });
    await initiateRefund(admin, input);
    revalidatePath("/admin/refunds");
    revalidatePath("/admin/payments");
  } catch (error: unknown) {
    redirect(withMessage("/admin/refunds", "error", errorMessage(error)));
  }
  redirect(withMessage("/admin/refunds", "saved", "Refund submitted to Razorpay for reconciliation."));
}
