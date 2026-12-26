"use server";

import { pool } from "@/db";
import { listSearch } from "@/lib/admin-list";
import { formatPrice } from "@/lib/format";
import { requireAdmin } from "@/server/admin/auth";

export async function findRefundablePayments(search: string) {
  await requireAdmin();
  const { rows } = await pool.query<{ id: string; reference: string; remaining: number }>(
    `SELECT p.id, o.reference, p.amount_paise - p.refunded_amount_paise AS remaining
       FROM payments p JOIN orders o ON o.id = p.order_id
      WHERE p.status = 'paid' AND p.razorpay_payment_id IS NOT NULL
        AND p.amount_paise > p.refunded_amount_paise
        AND (strpos(lower(o.reference), lower($1)) > 0
          OR strpos(lower(p.razorpay_payment_id), lower($1)) > 0
          OR strpos(lower(p.razorpay_order_id), lower($1)) > 0)
      ORDER BY p.created_at DESC, p.id DESC LIMIT 25`,
    [listSearch(search)],
  );
  return rows.map(({ id, reference, remaining }) => ({
    value: id, label: `${reference} - ${formatPrice(remaining)} remaining`,
  }));
}
