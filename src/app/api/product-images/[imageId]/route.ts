import { unstable_cache } from "next/cache";
import { z } from "zod";

import { pool } from "@/db";
import { PRODUCTS_CACHE_TAG } from "@/data/cache-tags";
import { productFiles } from "@/lib/storage";

export const runtime = "nodejs";

const getProductImageObjectKey = unstable_cache(
  async (imageId: string) => {
    const image = await pool.query<{ object_key: string }>(
      `SELECT i.object_key FROM product_images i JOIN products p ON p.id=i.product_id
        WHERE i.id=$1 AND p.active=true LIMIT 1`,
      [imageId],
    );
    return image.rows[0]?.object_key ?? null;
  },
  ["active-product-image-object-key"],
  { tags: [PRODUCTS_CACHE_TAG], revalidate: 3600 },
);

export async function GET(
  _request: Request,
  context: RouteContext<"/api/product-images/[imageId]">,
) {
  const parsed = z.object({ imageId: z.uuid() }).safeParse(await context.params);
  if (!parsed.success) return new Response("Not found", { status: 404 });
  const objectKey = await getProductImageObjectKey(parsed.data.imageId);
  if (!objectKey) return new Response("Not found", { status: 404 });
  try {
    const file = await productFiles.download(objectKey);
    return new Response(await file.arrayBuffer(), {
      headers: {
        "content-type": file.type || "application/octet-stream",
        "cache-control": "public, max-age=3600, stale-while-revalidate=86400",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
