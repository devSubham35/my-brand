import { createHash, randomBytes } from "node:crypto";
import { adminMailer } from "./mail";
import { pool } from "@/db";
import { getSiteUrl } from "@/lib/site-url";
import { invitationEmail } from "./invitation-email";

export function invitationDigest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function prepareInvitation(email: string) {
  const mailer = adminMailer();
  if (!mailer) return null;
  const site = getSiteUrl();
  if (site.protocol !== "https:" && !(process.env.NODE_ENV === "development" && site.hostname === "localhost")) {
    return null;
  }
  const token = randomBytes(32).toString("hex");
  // A fragment keeps the secret out of page requests and referrer headers.
  const url = new URL("/admin/invitation#" + token, site).href;
  return {
    hash: invitationDigest(token),
    async send() {
      await mailer.transport.sendMail({
        from: mailer.from, to: email, ...await invitationEmail(url),
      });
    },
  };
}

export async function findInvitation(token: string) {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) return null;
  const { rows } = await pool.query<{ id: string; email: string }>(
    `SELECT a.id, a.email
       FROM admins a WHERE NOT a.active AND a.invitation_hash=$1 AND a.invitation_expires_at>now()`,
    [invitationDigest(token)]);
  return rows[0] ?? null;
}
