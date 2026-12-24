"use server";

import { NEON_AUTH_SESSION_DATA_COOKIE_NAME } from "@neon/auth/server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

import { pool } from "@/db";
import { signupSchema } from "@/lib/auth/customer-contract";
import { auth } from "@/lib/auth/server";
import { getCustomerIdentity } from "@/server/customer/auth";

export async function updateProfileName(input: string) {
  const customer = await getCustomerIdentity();
  if (!customer) return { ok: false, message: "Sign in again to edit your name." } as const;

  const parsed = signupSchema.shape.name.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Enter a name between 2 and 100 characters." } as const;

  const name = parsed.data;
  try {
    const { error } = await auth.updateUser({ name });
    if (error) return { ok: false, message: "Couldn’t save your name. Please try again." } as const;
  } catch {
    return { ok: false, message: "Couldn’t reach the account service. Please try again." } as const;
  }

  // Checkout creates the customer row on the first purchase and syncs it on later purchases.
  let message = "Name updated.";
  try {
    await pool.query(
      "UPDATE customers SET name = $1, updated_at = now() WHERE auth_user_id = $2",
      [name, customer.authUserId],
    );
  } catch {
    message = "Profile name saved. Your customer record will sync at your next checkout.";
  }
  // Invalidate the cached profile without removing the sign-in token.
  (await cookies()).set(NEON_AUTH_SESSION_DATA_COOKIE_NAME, "", {
    path: "/", maxAge: 0, secure: true, httpOnly: true, sameSite: "lax",
  });
  revalidatePath("/account", "layout");
  return { ok: true, name, message } as const;
}
