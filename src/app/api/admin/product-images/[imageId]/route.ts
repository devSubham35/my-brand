import { revalidateTag } from "next/cache";
import { z } from "zod";

import { pool } from "@/db";
import { PRODUCTS_CACHE_TAG } from "@/data/cache-tags";
import { productFiles } from "@/lib/storage";
import { AdminAuthorizationError, requireAdmin } from "@/server/admin/auth";
import { isSameOriginRequest } from "@/server/admin/request-security";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/admin/product-images/[imageId]">,
) {
  try {
    await requireAdmin();
    const parsed = z.uuid().safeParse((await context.params).imageId);
    if (!parsed.success) return new Response("Not found", { status: 404 });

    const { rows } = await pool.query<{ object_key: string }>(
      "SELECT object_key FROM product_images WHERE id=$1",
      [parsed.data],
    );
    if (!rows[0]) return new Response("Not found", { status: 404 });

    const file = await productFiles.download(rows[0].object_key);
    return new Response(await file.arrayBuffer(), {
      headers: {
        "content-type": file.type || "application/octet-stream",
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error: unknown) {
    if (error instanceof AdminAuthorizationError) {
      return new Response("Unauthorized", { status: error.status });
    }
    return new Response("Image unavailable", { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: RouteContext<"/api/admin/product-images/[imageId]">,
) {
  try {
    const admin = await requireAdmin();
    if (!isSameOriginRequest(request)) {
      return Response.json({ code: "invalid_origin" }, { status: 403 });
    }
    const { imageId } = z.object({ imageId: z.uuid() }).parse(await context.params);
    const image = await pool.query<{ object_key: string; is_primary: boolean }>(
      "SELECT object_key,is_primary FROM product_images WHERE id=$1",
      [imageId],
    );
    const row = image.rows[0];
    if (!row) return Response.json({ code: "image_not_found" }, { status: 404 });
    if (row.is_primary) {
      return Response.json({ code: "primary_image", message: "Choose another primary image before deleting this one." }, { status: 409 });
    }
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("DELETE FROM product_images WHERE id=$1", [imageId]);
      await client.query(
        `INSERT INTO admin_audit_logs (admin_id,action,entity_type,entity_id,created_at)
         VALUES ($1,'product.image_deleted','product_image',$2,now())`,
        [admin.id, imageId],
      );
      await client.query("COMMIT");
    } catch (error: unknown) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
    await productFiles.delete(row.object_key).catch((error: unknown) => {
      console.error("Orphaned product image cleanup failed", error instanceof Error ? error.name : "UnknownError");
    });
    revalidateTag(PRODUCTS_CACHE_TAG, { expire: 0 });
    return Response.json({ deleted: true });
  } catch (error: unknown) {
    if (error instanceof AdminAuthorizationError) return Response.json({ code: "unauthorized" }, { status: error.status });
    console.error("Admin image deletion failed", error instanceof Error ? error.name : "UnknownError");
    return Response.json({ code: "delete_failed" }, { status: 500 });
  }
}
