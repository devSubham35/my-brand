import { z } from "zod";

import { pool } from "@/db";
import { productFiles } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/product-images/[imageId]">,
) {
  const parsed = z.object({ imageId: z.uuid() }).safeParse(await context.params);
  if (!parsed.success) return new Response("Not found", { status: 404 });
  const image = await pool.query<{ object_key: string }>(
    `SELECT i.object_key FROM product_images i JOIN products p ON p.id=i.product_id
      WHERE i.id=$1 AND p.active=true LIMIT 1`,
    [parsed.data.imageId],
  );
  if (!image.rows[0]) return new Response("Not found", { status: 404 });
  try {
    const file = await productFiles.download(image.rows[0].object_key);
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
