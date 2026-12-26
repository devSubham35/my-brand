import { randomUUID } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import type { PoolClient } from "pg";
import sharp from "sharp";
import { z } from "zod";

import { PRODUCTS_CACHE_TAG } from "@/data/cache-tags";
import { pool } from "@/db";
import { imageFileError, maximumImageBytes, maximumProductImages } from "@/lib/product-images";
import { productFiles } from "@/lib/storage";
import { AdminAuthorizationError, requireAdmin } from "./auth";
import { parseProductFormData } from "./product-form";
import { detectImageContentType, isSameOriginRequest } from "./request-security";
import { AdminServiceError, enforceAdminMutationRateLimit, saveProduct, writeAudit } from "./service";

type StoredImage = { id: string; object_key: string; is_primary: boolean };
type GalleryItem = { id: string; key?: string };

async function optimize(file: File) {
  const error = imageFileError(file);
  if (error) throw new AdminServiceError("invalid_image", error, 400);
  const bytes = Buffer.from(await file.arrayBuffer());
  if (detectImageContentType(bytes) !== file.type) {
    throw new AdminServiceError("invalid_image", "The file does not match its image format.", 400);
  }
  try {
    return await sharp(bytes, { limitInputPixels: 40000000 }).rotate().webp({ quality: 88 }).toBuffer();
  } catch {
    throw new AdminServiceError("invalid_image", "Choose a valid image up to 40 megapixels.", 400);
  }
}

async function cleanup(keys: string[]) {
  await Promise.all(keys.map(key => productFiles.delete(key).catch(() => {
    console.error("Product image cleanup failed");
  })));
}

export async function saveProductGalleryRequest(request: Request, productId?: string) {
  const uploads: string[] = [];
  const removed: string[] = [];
  try {
    const admin = await requireAdmin();
    if (!isSameOriginRequest(request)) return Response.json({ message: "Invalid origin." }, { status: 403 });
    if (productId !== undefined) z.uuid().parse(productId);
    if (Number(request.headers.get("content-length")) > maximumProductImages * maximumImageBytes + 1024 * 1024) {
      return Response.json({ message: "The upload is too large." }, { status: 413 });
    }
    await enforceAdminMutationRateLimit(admin.id, "product-image", 20);
    const body = await request.formData();
    const input = productId ? null : parseProductFormData(body);
    const entries = body.getAll("images");
    const original = z.array(z.uuid()).max(maximumProductImages).parse(body.getAll("original"));
    const previousPrimary = body.get("originalPrimary") ?? "";
    const primary = z.coerce.number().int().parse(body.get("primaryIndex") ?? (entries.length ? 0 : -1));
    const retained = entries.filter((entry): entry is string => typeof entry === "string");
    if (entries.length > maximumProductImages || (!productId && original.length) ||
        primary < (entries.length ? 0 : -1) || primary >= entries.length ||
        new Set(retained).size !== retained.length || retained.some(id => !original.includes(id)) ||
        (previousPrimary && !entries.length)) {
      throw new AdminServiceError("invalid_gallery", "Check the image order and select a display image.", 400);
    }

    const items: GalleryItem[] = [];
    const folder = productId ?? randomUUID();
    for (const entry of entries) {
      if (typeof entry === "string") {
        items.push({ id: entry });
      } else {
        const bytes = await optimize(entry);
        const id = randomUUID();
        const key = `products/${folder}/${id}.webp`;
        uploads.push(key);
        await productFiles.upload(key, bytes, { contentType: "image/webp" });
        items.push({ id, key });
      }
    }

    async function persist(client: PoolClient, id: string, name: string) {
      if (productId) {
        const { rows } = await client.query<StoredImage>(
          "SELECT id,object_key,is_primary FROM product_images WHERE product_id=$1 ORDER BY position,id FOR UPDATE", [id]);
        if (rows.length !== original.length || rows.some((row, i) => row.id !== original[i]) ||
            (rows.find(row => row.is_primary)?.id ?? "") !== previousPrimary) {
          throw new AdminServiceError("stale_gallery", "Images changed elsewhere. Refresh and try again.", 409);
        }
        for (const row of rows) {
          if (retained.includes(row.id)) continue;
          await client.query("DELETE FROM product_images WHERE product_id=$1 AND id=$2", [id, row.id]);
          removed.push(row.object_key);
        }
      }
      for (const [position, item] of items.entries()) {
        const values = [id, item.id, position, position === primary];
        if (item.key) {
          await client.query(
            `INSERT INTO product_images (product_id,id,position,is_primary,object_key,alt_text,created_at,updated_at)
             VALUES ($1,$2,$3,$4,$5,$6,now(),now())`, [...values, item.key, `${name} product image`]);
        } else {
          await client.query(
            "UPDATE product_images SET position=$3,is_primary=$4,updated_at=now() WHERE product_id=$1 AND id=$2", values);
        }
      }
      await writeAudit(client, admin.id, {
        action: "product.gallery_updated", entityType: "product", entityId: id,
        before: { ids: original, primary: previousPrimary },
        after: { ids: items.map(item => item.id), primary: items[primary]?.id },
      });
    }

    let savedId = productId;
    if (input) {
      savedId = await saveProduct(admin, input, undefined, items.length
        ? (client, id) => persist(client, id, input.name) : undefined);
    } else if (productId) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const { rows } = await client.query<{ name: string }>("SELECT name FROM products WHERE id=$1 FOR UPDATE", [productId]);
        if (!rows[0]) throw new AdminServiceError("product_not_found", "Product not found.", 404);
        await persist(client, productId, rows[0].name);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }
    uploads.length = 0;
    await cleanup(removed);
    revalidateTag(PRODUCTS_CACHE_TAG, { expire: 0 });
    revalidatePath("/admin/products");
    revalidatePath("/products");
    return Response.json({ ok: true, productId: savedId });
  } catch (error) {
    await cleanup(uploads);
    if (error instanceof AdminAuthorizationError || error instanceof AdminServiceError) {
      return Response.json({ message: error.message }, { status: error.status });
    }
    if (error instanceof z.ZodError) return Response.json({ message: "Check the product details and images." }, { status: 400 });
    console.error("Product gallery save failed", error instanceof Error ? error.name : "UnknownError");
    return Response.json({ message: "Unable to save the product and images. Please try again." }, { status: 500 });
  }
}
