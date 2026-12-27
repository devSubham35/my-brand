"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import sharp from "sharp";
import { reviewPhotoMaxBytes, reviewPhotoPresets } from "@/lib/review-photo";
import { detectImageContentType } from "@/server/admin/request-security";
import { pool } from "@/db";
import { getCustomerIdentity } from "./auth";

export async function submitReview(itemId: string, form: FormData) {
  const customer = await getCustomerIdentity();
  if (!customer) return { error: "Sign in again to send your review." };
  const rating = Number(form.get("rating"));
  const comment = form.get("comment");
  if (!z.uuid().safeParse(itemId).success || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
      typeof comment !== "string" || comment.trim().length > 600) {
    return { error: "Choose 1–5 stars and keep your comment under 601 characters." };
  }
  try {
    const keep = form.getAll("keepPhoto").map(Number);
    const attachments = form.getAll("photo");
    if (keep.length + attachments.length > 3 || new Set(keep).size !== keep.length ||
        keep.some(index => !Number.isInteger(index) || index < 1 || index > 3)) {
      return { error: "Choose up to 3 photos." };
    }
    const photos: Buffer[] = [];
    for (const attachment of attachments) {
      if (!(attachment instanceof File) || !attachment.size) return { error: "Choose a valid photo." };
      if (attachment.size > 750_000) return { error: "Please choose a smaller photo." };
      const bytes = Buffer.from(await attachment.arrayBuffer());
      if (!detectImageContentType(bytes)) return { error: "Choose a JPEG, PNG or WebP photo." };
      try {
        const image = sharp(bytes, { limitInputPixels: 16_000_000 }).rotate();
        for (const { edge, quality } of reviewPhotoPresets) {
          const photo = await image.clone()
            .resize(edge, edge, { fit: "inside", withoutEnlargement: true })
            .webp({ quality, effort: 5 }).toBuffer();
          if (photo.length > reviewPhotoMaxBytes) continue;
          photos.push(photo);
          break;
        }
      } catch { return { error: "This photo could not be read. Please choose another." }; }
    }
    if (photos.length !== attachments.length) return { error: "Please choose a smaller photo." };
    const result = await pool.query<{ slug: string }>(
      `WITH saved AS (
         INSERT INTO reviews (customer_id, product_id, order_item_id, rating, comment, photos)
         SELECT c.id, i.product_id, i.id, $3, $4, $5::bytea[] FROM order_items i
         JOIN orders o ON o.id = i.order_id JOIN customers c ON c.id = o.customer_id
         WHERE i.id = $1 AND c.auth_user_id = $2 AND o.status = 'delivered'
         ON CONFLICT (customer_id, product_id) DO UPDATE SET rating = excluded.rating,
           comment = excluded.comment, status = 'pending', rejection_reason = NULL,
           photos = ARRAY(SELECT reviews.photos[idx] FROM unnest($6::int[]) AS idx
                          WHERE idx <= cardinality(reviews.photos)) || excluded.photos,
           updated_at = now(), revision = reviews.revision + 1
         RETURNING product_id
       ) SELECT p.slug FROM saved JOIN products p ON p.id = saved.product_id`,
      [itemId, customer.authUserId, rating, comment.trim(), photos, keep],
    );
    if (!result.rows[0]) return { error: "Only items in your delivered orders can be reviewed." };
    revalidatePath(`/products/${result.rows[0].slug}`);
    revalidatePath("/products");
    revalidatePath("/");
    revalidatePath("/account", "layout");
    revalidatePath("/admin/reviews");
    return { error: null };
  } catch {
    return { error: "Your review could not be saved. Please try again." };
  }
}
