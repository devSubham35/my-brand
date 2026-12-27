import "server-only";
import { pool } from "@/db";
import type { ProductDetailData } from "@/data/products";

export async function getProductReviews(product: ProductDetailData, requestedPage: number) {
  const size = 6;
  const summary = product.reviewSummary;
  const pages = Math.max(1, Math.ceil(summary.count / size));
  const page = Math.min(requestedPage, pages);
  const { rows } = await pool.query<{ id: string; rating: number; comment: string; name: string; photo_count: number }>(
    `SELECT r.id, r.rating, r.comment, cardinality(r.photos) AS photo_count,
       CASE WHEN c.name LIKE '%@%' THEN 'Shopper' ELSE split_part(trim(c.name),' ',1) END AS name
     FROM reviews r JOIN customers c ON c.id = r.customer_id
     WHERE r.product_id = $1 AND r.status = 'published'
     ORDER BY r.updated_at DESC, r.id DESC LIMIT $2 OFFSET $3`, [product.id, size, (page - 1) * size],
  );
  return { ...summary, rows, page, pages };
}
