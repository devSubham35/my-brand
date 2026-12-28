import { cartProductsRequestSchema } from "@/lib/cart-contract";
import { getCartProductsByIds } from "@/data/products";
import { pool } from "@/db";
import {
  FREE_SHIPPING_THRESHOLD_PAISE,
  STANDARD_SHIPPING_PAISE,
} from "@/lib/shipping";

export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = cartProductsRequestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid product IDs" },
      { status: 400 },
    );
  }

  const [products, settings] = await Promise.all([
    getCartProductsByIds([...new Set(parsed.data.ids)]),
    pool.query<{
      default_shipping_paise: number;
      free_shipping_threshold_paise: number;
    }>(
      `SELECT default_shipping_paise,free_shipping_threshold_paise
         FROM store_settings WHERE id='default'`,
    ),
  ]);
  return Response.json({
    products,
    shipping: {
      standardShippingPaise:
        settings.rows[0]?.default_shipping_paise ?? STANDARD_SHIPPING_PAISE,
      freeShippingThresholdPaise:
        settings.rows[0]?.free_shipping_threshold_paise ?? FREE_SHIPPING_THRESHOLD_PAISE,
    },
  });
}
