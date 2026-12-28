import { getWishlistProductsByIds } from "@/data/products";
import { wishlistProductsRequestSchema } from "@/lib/wishlist-contract";

export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = wishlistProductsRequestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid product IDs" }, { status: 400 });
  }

  const requestedIds = [...new Set(parsed.data.ids)];
  const products = await getWishlistProductsByIds(requestedIds);
  const positionById = new Map(requestedIds.map((id, index) => [id, index]));

  products.sort(
    (first, second) =>
      (positionById.get(first.id) ?? Number.MAX_SAFE_INTEGER) -
      (positionById.get(second.id) ?? Number.MAX_SAFE_INTEGER),
  );

  return Response.json({ products });
}
