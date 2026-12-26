"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAdmin } from "@/server/admin/auth";
import { PRODUCTS_CACHE_TAG } from "@/data/cache-tags";
import { shippingRupeesSchema } from "@/lib/admin-form-schemas";
import { initiateRefund, refundInputSchema } from "@/server/admin/refund-service";
import {
  AdminServiceError,
  adjustInventory,
  inventoryAdjustmentSchema,
  productInputSchema,
  saveProduct,
  setProductActive,
  settingsInputSchema,
  updateOrderStatus,
  updateStoreSettings,
} from "@/server/admin/service";

function value(formData: FormData, name: string): FormDataEntryValue | null {
  return formData.get(name);
}

function rupeesToPaise(entry: FormDataEntryValue | null, optional = false): number | undefined {
  if (entry === "" || entry === null) return optional ? undefined : 0;
  const rupees = z.coerce.number().nonnegative().multipleOf(0.01).parse(entry);
  return Math.round(rupees * 100);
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

function parseProductFormData(formData: FormData) {
  const nutritionValues = ["nutritionServingSizeGrams","nutritionEnergyKcal","nutritionProteinGrams","nutritionCarbohydratesGrams","nutritionFatGrams","nutritionFiberGrams"].map((name)=>value(formData,name));
  const nutrition = nutritionValues.every((item)=>item === "" || item === null) ? undefined : {
    servingSizeGrams:nutritionValues[0],energyKcal:nutritionValues[1],proteinGrams:nutritionValues[2],
    carbohydratesGrams:nutritionValues[3],fatGrams:nutritionValues[4],fiberGrams:nutritionValues[5],
  };
  return productInputSchema.parse({
    name: value(formData, "name"), slug: value(formData, "slug"), sku: value(formData, "sku"),
    description: value(formData, "description"),
    pricePaise: rupeesToPaise(value(formData, "pricePaise")), compareAtPricePaise: rupeesToPaise(value(formData, "compareAtPricePaise"), true),
    packSizeGrams: value(formData, "packSizeGrams"), ingredients: value(formData, "ingredients"),
    nutrition,
    stockQuantity: value(formData, "stockQuantity"), featured: value(formData, "featured"), active: value(formData, "active"),
  });
}

export type CreateProductModalResult =
  | { ok: true; productId: string }
  | { ok: false; message: string };

export async function createProductModalAction(formData: FormData): Promise<CreateProductModalResult> {
  const admin = await requireAdmin();
  try {
    const productId = await saveProduct(admin, parseProductFormData(formData));
    updateTag(PRODUCTS_CACHE_TAG);
    revalidatePath("/admin/products");
    revalidatePath("/products");
    return { ok: true, productId };
  } catch (error: unknown) {
    return { ok: false, message: errorMessage(error) };
  }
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

export async function updateOrderStatusAction(orderId: string, formData: FormData) {
  const admin = await requireAdmin();
  try {
    await updateOrderStatus(
      admin,
      z.uuid().parse(orderId),
      z.enum(["processing", "packed", "shipped", "delivered", "cancelled"]).parse(value(formData, "status")),
      z.string().trim().max(500).parse(String(value(formData, "reason") ?? "")),
    );
    revalidatePath(`/admin/orders/${orderId}`);
    revalidatePath("/admin/orders");
  } catch (error: unknown) {
    redirect(withMessage(`/admin/orders/${orderId}`, "error", errorMessage(error)));
  }
  redirect(withMessage(`/admin/orders/${orderId}`, "saved", "Order status updated."));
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
