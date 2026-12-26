import { z } from "zod";

import { pool } from "@/db";
import { productFiles } from "@/lib/storage";

export const runtime = "nodejs";

function imageNotFound() {
  return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
}

export async function GET(
  _request: Request,
  context: RouteContext<"/api/product-images/[imageId]">,
) {
  const parsed = z.object({ imageId: z.uuid() }).safeParse(await context.params);
  if (!parsed.success) return imageNotFound();

  const { rows } = await pool.query<{ object_key: string }>(
    `SELECT i.object_key FROM product_images i JOIN products p ON p.id=i.product_id
      WHERE i.id=$1 AND p.active=true`,
    [parsed.data.imageId],
  );
  if (!rows[0]) return imageNotFound();

  try {
    const file = await productFiles.download(rows[0].object_key);
    return new Response(await file.arrayBuffer(), {
      headers: {
        "content-type": file.type || "application/octet-stream",
        "cache-control": "public, max-age=3600, stale-while-revalidate=86400",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return imageNotFound();
  }
}
