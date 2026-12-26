"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { changeAccess, changeAdminName, changeAdminVerification, grantAdminSession } from "@/server/admin/access";
import { adminEmailOtpEnabled, requireAdmin } from "@/server/admin/auth";
import { activeAdmin, codeDigest, issueAdminCode } from "@/server/admin/challenge";
import { adminSessionId, endAdminSession, readProof, secret, setAdminSession } from "@/server/admin/session";
import { verifyAdminPassword } from "@/server/admin/password";
import { AdminServiceError, enforceAdminMutationRateLimit } from "@/server/admin/service";
import { prepareInvitation } from "@/server/admin/invitations";

const address = z.string().trim().toLowerCase().max(254).pipe(z.email());
const credentials = z.object({
  email: address,
  password: z.string().optional(),
  resend: z.boolean().optional(),
  code: z.string().trim().regex(/^\d{6}$/).optional(),
  mode: z.enum(["password", "otp"]),
});

export async function updateMyAdminName(raw: string) {
  const admin = await requireAdmin();
  const name = z.string().trim().min(1).max(80).safeParse(raw);
  if (!name.success) return "Enter a name of up to 80 characters.";
  if (name.data === admin.name) return null;
  await enforceAdminMutationRateLimit(admin.id, "name", 10);
  if (!await changeAdminName(admin, name.data)) return "Unable to update your name.";
  revalidatePath("/admin", "layout");
  return null;
}

export async function updateAdminAccess(raw: string, action: "invite" | "resend" | "remove") {
  const admin = await requireAdmin();
  const email = address.safeParse(raw);
  if (!email.success || !["invite", "resend", "remove"].includes(action)) return "Invalid access request.";
  if (email.data === admin.email.toLowerCase()) return "You can’t change your own access.";
  await enforceAdminMutationRateLimit(admin.id, "access", 10);
  const invite = action === "remove" ? null : prepareInvitation(email.data);
  if (action !== "remove" && !invite) return "Check the SMTP settings and SITE_URL before inviting admins.";
  const changed = await changeAccess(admin, email.data, action, invite?.hash);
  if (!changed) return action === "invite" ? "This address already has access or a pending invitation." : "Access has changed. Refresh the list.";
  revalidatePath("/admin/access");
  if (invite) {
    try {
      await invite.send();
    } catch (error) {
      if (error instanceof Error && "code" in error) {
        if (error.code === "EAUTH") return "SMTP sign-in failed. Check SMTP_USER and SMTP_PASSWORD, then select Send again.";
        if (error.code === "EENVELOPE") return "Check the invitation sender and recipient email addresses, then select Send again.";
      }
      return "Invitation delivery could not be confirmed. Select Send again in Admin access to retry.";
    }
  }
  return null;
}

export async function setAdminVerification(enabled: boolean) {
  const admin = await requireAdmin();
  const sessionId = await adminSessionId();
  if (!sessionId || typeof enabled !== "boolean") throw new Error("Invalid sign-in setting.");
  await enforceAdminMutationRateLimit(admin.id, "verification", 10);
  await changeAdminVerification(admin, sessionId, enabled);
  revalidatePath("/admin/settings");
  revalidatePath("/admin/access");
}

export async function adminSignOut() {
  await endAdminSession();
}

export type SignInResult = { step: "code"; seconds: number } | { step: "done" } | { error: string; restart?: boolean };

export async function adminSignIn(raw: z.infer<typeof credentials>): Promise<SignInResult> {
  const parsed = credentials.safeParse(raw);
  if (!parsed.success) return { error: "Check your email and sign-in details." };
  const { mode, password, code, resend, email } = parsed.data;
  const otp = mode === "otp";
  const failure = { error: "Check your admin email and password. Use “Forgot password?” to set a new password." };
  const expired = { error: "Verification expired. Enter your password again.", restart: true };
  if ((await adminEmailOtpEnabled()) !== otp) {
    return { error: "The sign-in method has changed. Refresh this page." };
  }
  try {
    if (resend && code) return failure;
    const bucket = code ? "verify" : resend ? "resend" : "password";
    await enforceAdminMutationRateLimit(email, bucket, code ? 6 : 10);
    const admin = await activeAdmin(email);
    if (!otp && (code || resend)) return failure;
    if (!code && !resend) {
      if (!password?.trim() || !await verifyAdminPassword(password, admin?.password_hash ?? null)) return failure;
    }
    if (!admin?.password_hash) return failure;
    if (otp && !code) {
      const seconds = await issueAdminCode(admin, "login", resend);
      return seconds ? { step: "code", seconds } : expired;
    }
    const proofHash = otp ? await readProof() : null;
    if (otp && !proofHash) return expired;
    const session = secret();
    const granted = await grantAdminSession({
      adminId: admin.id, passwordHash: admin.password_hash, sessionId: session.hash, otp,
      proofHash: proofHash ?? undefined, codeHash: code ? codeDigest(admin.id, "login", code) : undefined,
    });
    if (!granted) return otp ? { error: "Invalid or expired code. Try again." } : expired;
    await setAdminSession(session.value);
    return { step: "done" };
  } catch (error) {
    if (error instanceof AdminServiceError && error.code === "rate_limited") {
      return { error: "Too many attempts. Wait 15 minutes before trying again." };
    }
    return { error: "Unable to complete sign-in. Please try again." };
  }
}
