"use server";

import { activeAdmin, codeDigest, issueAdminCode } from "@/server/admin/challenge";
import { adminPasswordHint, validNewAdminPassword, hashAdminPassword } from "@/server/admin/password";
import { forgotPasswordSchema } from "@/lib/auth/customer-contract";
import { resetPasswordWithCode } from "@/server/admin/access";
import { resetCodeValid, reserveResetEmail, resetWaitSeconds } from "@/server/admin/recovery";
import { AdminServiceError, enforceAdminMutationRateLimit } from "@/server/admin/service";

type Result = { error?: string; seconds?: number; invalidCode?: boolean };
const invalid = { error: "Invalid or expired code. Check the code or request a new one.", invalidCode: true };

function requestError(error: unknown): Result {
  return { error: error instanceof AdminServiceError && error.code === "rate_limited"
    ? "Too many attempts. Wait 15 minutes before trying again."
    : "Password recovery is unavailable right now. Please try again later." };
}

export async function requestAdminReset(rawEmail: string): Promise<Result> {
  const parsed = forgotPasswordSchema.safeParse({ email: rawEmail });
  if (!parsed.success) return { error: "Enter a valid email address." };
  const { email } = parsed.data;
  try {
    await enforceAdminMutationRateLimit(email, "reset-request", 8);
    const admin = await activeAdmin(email);
    if (!admin) {
      // Mirror the public countdown without creating or sending an admin code.
      await reserveResetEmail(email);
      return { seconds: await resetWaitSeconds(email) };
    }
    // The code row owns the cooldown and is cleared if SMTP delivery fails.
    return { seconds: (await issueAdminCode(admin, "reset")) ?? 120 };
  } catch (error) {
    return requestError(error);
  }
}

export async function verifyAdminResetCode(rawEmail: string, otp: string): Promise<Result> {
  const email = forgotPasswordSchema.shape.email.safeParse(rawEmail).data;
  if (!email || typeof otp !== "string" || !/^\d{6}$/.test(otp)) return invalid;
  try {
    await enforceAdminMutationRateLimit(email, "reset-code-check", 6);
    const admin = await activeAdmin(email);
    return admin && await resetCodeValid(admin.id, otp) ? {} : invalid;
  } catch (error) {
    return requestError(error);
  }
}

export async function resetAdminPassword(form: FormData): Promise<Result> {
  const email = forgotPasswordSchema.shape.email.safeParse(form.get("email")).data;
  if (!email) return { error: "Your request expired. Start a new reset request." };
  const otp = form.get("otp");
  if (typeof otp !== "string" || !/^\d{6}$/.test(otp)) return invalid;
  const password = form.get("password");
  if (!validNewAdminPassword(password)) return { error: adminPasswordHint };
  if (password !== form.get("passwordConfirmation")) return { error: "Passwords do not match." };
  try {
    await enforceAdminMutationRateLimit(email, "reset-verify", 6);
    const admin = await activeAdmin(email);
    if (!admin || !await resetCodeValid(admin.id, otp)) return invalid;
    const updated = await resetPasswordWithCode(admin.id, codeDigest(admin.id, "reset", otp), await hashAdminPassword(password));
    if (!updated) return invalid;
  } catch (error) {
    return requestError(error);
  }
  return {};
}
