import { z } from "zod";
import { pool } from "@/db";
import { getAdminIdentity } from "@/server/admin/auth";
import { getCustomerIdentity } from "@/server/customer/auth";

export async function GET(request: Request, context: RouteContext<"/api/review-photos/[id]">) {
  const { id } = await context.params;
  const headers = { "Cache-Control": "private, no-store" };
  const index = new URL(request.url).searchParams.get("index") ?? "1";
  if (!z.uuid().safeParse(id).success || !/^[1-3]$/.test(index)) return new Response(null, { status: 404, headers });
  const { rows: [review] } = await pool.query<{ status: string; auth_user_id: string; photo: Buffer }>(
    `SELECT r.status, c.auth_user_id, r.photos[$2] AS photo FROM reviews r JOIN customers c ON c.id = r.customer_id
     WHERE r.id = $1 AND r.photos[$2] IS NOT NULL`, [id, index],
  );
  if (!review || (review.status !== "published" && !await getAdminIdentity() &&
      (await getCustomerIdentity())?.authUserId !== review.auth_user_id)) {
    return new Response(null, { status: 404, headers });
  }
  return new Response(new Uint8Array(review.photo), { headers: { ...headers, "Content-Type": "image/webp" } });
}
