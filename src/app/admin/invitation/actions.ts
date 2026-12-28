"use server";

import { revalidatePath } from "next/cache";
import { activateInvitation } from "@/server/admin/access";
import { adminPasswordHint, validNewAdminPassword, hashAdminPassword } from "@/server/admin/password";
import { findInvitation, invitationDigest } from "@/server/admin/invitations";
import { enforceAdminMutationRateLimit } from "@/server/admin/service";

export async function invitationDetails(token: string) {
  const invite = await findInvitation(token);
  return invite ? { email: invite.email } : null;
}

const expired = "This invitation has expired or is no longer available. Ask an admin for a new link.";

export async function acceptInvitation(token: string, form: FormData) {
  const invite = await findInvitation(token);
  if (!invite) return expired;
  await enforceAdminMutationRateLimit(invite.id, "accept-invitation", 10);
  const password = form.get("password");
  if (!validNewAdminPassword(password)) return adminPasswordHint;
  if (password !== form.get("passwordConfirmation")) return "Passwords do not match.";
  const hash = await hashAdminPassword(password);
  if (!await activateInvitation(invite.id, invitationDigest(token), hash)) return expired;
  revalidatePath("/admin/access");
  return null;
}
