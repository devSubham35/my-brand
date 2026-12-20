"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAdmin } from "@/server/admin/auth";
import { initiateRefund, refundInputSchema } from "@/server/admin/refund-service";
import {
  AdminServiceError,
  adjustInventory,
  archiveProduct,
  inventoryAdjustmentSchema,
  productInputSchema,
  saveProduct,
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

function parseProductFormData(formData: FormData) {
  const nutritionValues = ["nutritionServingSizeGrams","nutritionEnergyKcal","nutritionProteinGrams","nutritionCarbohydratesGrams","nutritionFatGrams","nutritionFiberGrams"].map((name)=>value(formData,name));
  const nutrition = nutritionValues.every((item)=>item === "" || item === null) ? undefined : {
    servingSizeGrams:nutritionValues[0],energyKcal:nutritionValues[1],proteinGrams:nutritionValues[2],
    carbohydratesGrams:nutritionValues[3],fatGrams:nutritionValues[4],fiberGrams:nutritionValues[5],
  };
  return productInputSchema.parse({
    name: value(formData, "name"), slug: value(formData, "slug"), sku: value(formData, "sku"),
    description: value(formData, "description"), imageUrl: value(formData, "imageUrl"),
    pricePaise: value(formData, "pricePaise"), compareAtPricePaise: value(formData, "compareAtPricePaise"),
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
    revalidatePath("/admin/products");
    revalidatePath("/products");
    return { ok: true, productId };
  } catch (error: unknown) {
    return { ok: false, message: errorMessage(error) };
  }
}

export async function saveProductAction(productId: string | undefined, formData: FormData) {
  const admin = await requireAdmin();
  let destination = productId ? `/admin/products/${productId}/edit` : "/admin/products/new";
  try {
    const input = parseProductFormData(formData);
    const savedId = await saveProduct(admin, input, productId);
    revalidatePath("/admin/products");
    revalidatePath("/products");
    destination = `/admin/products/${savedId}/edit`;
  } catch (error: unknown) {
    redirect(withMessage(destination, "error", errorMessage(error)));
  }
  redirect(withMessage(destination, "saved", "Product saved."));
}

export async function archiveProductAction(productId: string) {
  const admin = await requireAdmin();
  try {
    await archiveProduct(admin, z.uuid().parse(productId));
    revalidatePath("/admin/products");
    revalidatePath("/products");
  } catch (error: unknown) {
    redirect(withMessage("/admin/products", "error", errorMessage(error)));
  }
  redirect(withMessage("/admin/products", "saved", "Product archived."));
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
      defaultShippingPaise: value(formData, "defaultShippingPaise"),
      freeShippingThresholdPaise: value(formData, "freeShippingThresholdPaise"),
      lowStockThreshold: value(formData, "lowStockThreshold"), announcement: value(formData, "announcement"),
    });
    await updateStoreSettings(admin, input);
    revalidatePath("/admin/settings");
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
