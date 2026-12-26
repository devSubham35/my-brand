import { z } from "zod";

const requiredInteger = (message: string, minimum = 0) => z.preprocess(
  (value) => value === "" || value === null ? undefined : value,
  z.coerce.number({ error: message }).int(message).min(minimum, message),
);
const requiredRupees = (message: string) => z.preprocess(
  (value) => value === "" || value === null ? undefined : value,
  z.coerce.number({ error: message }).positive(message).multipleOf(0.01, "Use no more than 2 decimal places."),
);
export const shippingRupeesSchema = z.preprocess(
  (value) => value === "" || value === null ? undefined : value,
  z.coerce.number({ error: "Enter a shipping amount in rupees." })
    .nonnegative("Shipping amounts cannot be negative.")
    .max(21_474_836.47, "Shipping amount is too large.")
    .multipleOf(0.01, "Use no more than 2 decimal places."),
);
const optionalRupees = z.preprocess(
  (value) => value === "" || value === null ? undefined : value,
  z.coerce.number().nonnegative().multipleOf(0.01, "Use no more than 2 decimal places.").optional(),
);
const optionalNutrition = z.preprocess(
  (value) => value === "" || value === null ? undefined : value,
  z.coerce.number().nonnegative().optional(),
);

export const productAdminFormSchema = z.object({
  name: z.string().trim().min(2, "Product name must contain at least 2 characters.").max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only.").max(120),
  sku: z.string().trim().max(64).optional().or(z.literal("")),
  description: z.string().trim().min(10, "Description must contain at least 10 characters.").max(4000),
  pricePaise: requiredRupees("Enter a valid selling price."),
  compareAtPricePaise: optionalRupees,
  packSizeGrams: requiredInteger("Enter a valid pack size.", 1).pipe(z.number().max(10000)),
  ingredients: z.string().trim().min(1, "Add at least one ingredient.").refine((value) => value.split(",").filter((item) => item.trim()).length <= 50, "Use no more than 50 ingredients."),
  stockQuantity: requiredInteger("Enter a valid stock quantity."),
  nutritionServingSizeGrams: optionalNutrition,
  nutritionEnergyKcal: optionalNutrition,
  nutritionProteinGrams: optionalNutrition,
  nutritionCarbohydratesGrams: optionalNutrition,
  nutritionFatGrams: optionalNutrition,
  nutritionFiberGrams: optionalNutrition,
  featured: z.string().optional(),
  active: z.string().optional(),
}).superRefine((values, context) => {
  if (values.compareAtPricePaise !== undefined && values.compareAtPricePaise < values.pricePaise) {
    context.addIssue({ code: "custom", path: ["compareAtPricePaise"], message: "Compare-at price cannot be below the selling price." });
  }
  const nutrition = [values.nutritionServingSizeGrams, values.nutritionEnergyKcal, values.nutritionProteinGrams, values.nutritionCarbohydratesGrams, values.nutritionFatGrams, values.nutritionFiberGrams];
  const completed = nutrition.filter((value) => value !== undefined).length;
  if (completed > 0 && completed < nutrition.length) {
    context.addIssue({ code: "custom", path: ["nutritionServingSizeGrams"], message: "Complete every nutrition field or leave all of them blank." });
  }
});

const search = z.string().trim().max(120, "Search must be 120 characters or fewer.").optional().or(z.literal(""));

export const adminFormSchemas = {
  empty: z.object({}),
  inventorySearch: z.object({ q: search }),
  productFilter: z.object({ q: search, status: z.enum(["all", "in_stock", "out_of_stock", "active", "inactive"]) }),
  paymentFilter: z.object({ q: search, status: z.enum(["all", "pending", "paid", "failed", "refunded"]) }),
  orderFilter: z.object({
    q: search,
    status: z.enum(["all", "pending_payment", "confirmed", "processing", "packed", "shipped", "delivered", "cancelled", "expired"]),
    payment: z.enum(["all", "pending", "paid", "failed", "refunded"]),
    sort: z.enum(["oldest", "newest"]),
  }),
  inventoryAdjustment: z.object({
    productId: z.uuid("Invalid product identifier."),
    quantityChange: z.coerce.number().int("Quantity must be a whole number.").refine((value) => value !== 0, "Quantity change cannot be zero."),
    reason: z.string().trim().min(3, "Reason must contain at least 3 characters.").max(500),
  }),
  orderStatus: z.object({ status: z.string().trim().min(1, "Select an order status."), reason: z.string().trim().max(500).optional().or(z.literal("")) }),
  settings: z.object({
    storeName: z.string().trim().min(2, "Store name must contain at least 2 characters.").max(120),
    contactInformation: z.string().trim().max(1000),
    supportEmail: z.email("Enter a valid support email.").or(z.literal("")),
    supportPhone: z.string().trim().regex(/^(?:[6-9]\d{9})?$/, "Enter a valid 10-digit Indian mobile number."),
    supportHours: z.string().trim().max(200),
    supportInstructions: z.string().trim().max(1000),
    defaultShippingRupees: shippingRupeesSchema,
    freeShippingThresholdRupees: shippingRupeesSchema,
    lowStockThreshold: requiredInteger("Enter a valid low-stock threshold.").pipe(z.number().max(100000)),
    announcement: z.string().trim().max(500),
  }),
  refund: z.object({
    paymentId: z.uuid("Select a captured payment."),
    amountPaise: requiredInteger("Enter a valid refund amount.", 1),
    reason: z.string().trim().min(5, "Reason must contain at least 5 characters.").max(500),
    confirmation: z.literal("REFUND", { error: "Type REFUND exactly to confirm." }),
    idempotencyKey: z.uuid("Invalid refund request identifier."),
  }),
  product: productAdminFormSchema,
  productImage: z.object({
    file: z.custom<File>((value) => typeof File !== "undefined" && value instanceof File && value.size > 0, "Select an image file.")
      .refine((file) => typeof File !== "undefined" && file instanceof File && file.size <= 5 * 1024 * 1024, "Image must be 5 MB or smaller.")
      .refine((file) => typeof File !== "undefined" && file instanceof File && ["image/jpeg", "image/png", "image/webp"].includes(file.type), "Use a JPG, PNG or WebP image."),
    primary: z.string().optional(),
  }),
} as const;

export type AdminFormSchemaName = keyof typeof adminFormSchemas;
