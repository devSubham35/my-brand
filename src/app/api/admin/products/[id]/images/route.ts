import { randomUUID } from "node:crypto";
import { saveProductGalleryRequest } from "@/server/admin/product-gallery";
import { revalidateTag } from "next/cache";
import { z } from "zod";

import { pool } from "@/db";
import { PRODUCTS_CACHE_TAG } from "@/data/cache-tags";
import { maximumProductImages } from "@/lib/product-images";
import { productFiles } from "@/lib/storage";
import { AdminAuthorizationError, requireAdmin } from "@/server/admin/auth";
import { detectImageContentType, isSameOriginRequest } from "@/server/admin/request-security";
import { enforceAdminMutationRateLimit } from "@/server/admin/service";

export const runtime = "nodejs";

const parametersSchema = z.object({ id: z.uuid() });
const allowedTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);
const maximumBytes = 5 * 1024 * 1024;

class ProductImageLimitError extends Error {}

export async function PUT(request: Request, context: RouteContext<"/api/admin/products/[id]/images">) {
  return saveProductGalleryRequest(request, (await context.params).id);
}

export async function POST(
  request: Request,
  context: RouteContext<"/api/admin/products/[id]/images">,
) {
  let objectKey: string | undefined;
  try {
    const admin = await requireAdmin();
    if (!isSameOriginRequest(request)) {
      return Response.json({ code: "invalid_origin" }, { status: 403 });
    }
    await enforceAdminMutationRateLimit(admin.id, "product-image", 20);
    const parameters = parametersSchema.parse(await context.params);
    const body = await request.formData();
    const file = body.get("file");
    if (!(file instanceof File)) {
      return Response.json({ code: "file_required", message: "Select an image." }, { status: 400 });
    }
    if (!allowedTypes.has(file.type) || file.size <= 0 || file.size > maximumBytes) {
      return Response.json(
        { code: "invalid_image", message: "Use a JPEG, PNG or WebP image up to 5 MB." },
        { status: 400 },
      );
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const detectedType = detectImageContentType(bytes);
    const extension = detectedType ? allowedTypes.get(detectedType) : undefined;
    if (!detectedType || detectedType !== file.type || !extension) {
      return Response.json(
        { code: "invalid_image_content", message: "The selected file is not a valid JPEG, PNG or WebP image." },
        { status: 400 },
      );
    }
    const product = await pool.query<{ name: string }>("SELECT name FROM products WHERE id=$1", [parameters.id]);
    if (!product.rows[0]) return Response.json({ code: "product_not_found" }, { status: 404 });

    const imageId = randomUUID();
    objectKey = `products/${parameters.id}/${imageId}.${extension}`;
    await productFiles.upload(objectKey, bytes, { contentType: detectedType });
    const primary = body.get("primary") === "true";
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT id FROM products WHERE id=$1 FOR UPDATE", [parameters.id]);
      const imageCount = await client.query<{ count: number }>(
        "SELECT count(*)::int AS count FROM product_images WHERE product_id=$1",
        [parameters.id],
      );
      if ((imageCount.rows[0]?.count ?? maximumProductImages) >= maximumProductImages) {
        throw new ProductImageLimitError();
      }
      if (primary) await client.query("UPDATE product_images SET is_primary=false WHERE product_id=$1", [parameters.id]);
      const position = await client.query<{ position: number }>(
        "SELECT COALESCE(max(position)+1,0)::int AS position FROM product_images WHERE product_id=$1",
        [parameters.id],
      );
      await client.query(
        `INSERT INTO product_images
          (id,product_id,object_key,alt_text,position,is_primary,created_at,updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,now(),now())`,
        [imageId, parameters.id, objectKey, `${product.rows[0].name} product image`, position.rows[0]?.position ?? 0, primary],
      );
      await client.query(
        `INSERT INTO admin_audit_logs (admin_id,action,entity_type,entity_id,after,created_at)
         VALUES ($1,'product.image_uploaded','product_image',$2,$3::jsonb,now())`,
        [admin.id, imageId, JSON.stringify({ productId: parameters.id, primary })],
      );
      await client.query("COMMIT");
    } catch (error: unknown) {
      await client.query("ROLLBACK");
      throw error;
    } finally { client.release(); }
    revalidateTag(PRODUCTS_CACHE_TAG, { expire: 0 });
    return Response.json({ id: imageId, url: `/api/product-images/${imageId}` }, { status: 201 });
  } catch (error: unknown) {
    if (objectKey) await productFiles.delete(objectKey).catch(() => undefined);
    if (error instanceof AdminAuthorizationError) {
      return Response.json({ code: "unauthorized" }, { status: error.status });
    }
    if (error instanceof ProductImageLimitError) {
      return Response.json(
        { code: "image_limit_reached", message: `A product can have a maximum of ${maximumProductImages} images.` },
        { status: 409 },
      );
    }
    console.error("Admin image upload failed", error instanceof Error ? error.name : "UnknownError");
    return Response.json({ code: "upload_failed", message: "The image could not be uploaded." }, { status: 500 });
  }
}
