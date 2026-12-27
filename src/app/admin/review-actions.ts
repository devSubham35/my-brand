"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { pool } from "@/db";
import { requireAdmin } from "@/server/admin/auth";

export async function moderateReview(id: string, revision: number, form: FormData) {
  const admin = await requireAdmin();
  const status = form.get("decision");
  const reason = String(form.get("reason") ?? "").trim();
  if (!z.uuid().safeParse(id).success || !Number.isSafeInteger(revision) ||
      (status !== "published" && status !== "rejected") ||
      (status === "rejected" && (!reason || reason.length > 240))) {
    redirect("/admin/reviews?error=Enter+a+rejection+reason+of+1–240+characters.");
  }
  const result = await pool.query<{ slug: string }>(
    `WITH moderated AS (
       UPDATE reviews SET status = $3, rejection_reason = $4, updated_at = now(), revision = revision + 1
       WHERE id = $1 AND revision = $2 AND status = 'pending' RETURNING id, product_id, status, rejection_reason
     ), audit AS (
       INSERT INTO admin_audit_logs (admin_id, action, entity_type, entity_id, after)
       SELECT $5, 'review.moderated', 'review', id::text,
         jsonb_build_object('status',status,'reason',rejection_reason) FROM moderated
     ) SELECT p.slug FROM moderated JOIN products p ON p.id = moderated.product_id`,
    [id, revision, status, status === "rejected" ? reason : null, admin.id],
  );
  if (!result.rows[0]) redirect("/admin/reviews?error=This+review+changed.+Refresh+and+check+the+latest+version.");
  revalidatePath(`/products/${result.rows[0].slug}`);
  revalidatePath("/products");
  revalidatePath("/");
  revalidatePath("/account", "layout");
  revalidatePath("/admin/reviews");
}
