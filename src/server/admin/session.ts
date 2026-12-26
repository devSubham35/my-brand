import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { pool } from "@/db";

const secure = process.env.NODE_ENV === "production";
const sessionName = secure ? "__Host-admin-session" : "admin-session";
const proofName = "admin-password-check";
export const sessionSeconds = 12 * 60 * 60;

export function secret() {
  const value = randomBytes(32).toString("hex");
  return { value, hash: digest(value) };
}

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

async function read(name: string) {
  const value = (await cookies()).get(name)?.value;
  return value && /^[a-f0-9]{64}$/.test(value) ? digest(value) : null;
}

export const adminSessionId = () => read(sessionName);
export const readProof = () => read(proofName);

export async function setProof(value: string) {
  (await cookies()).set(proofName, value, {
    httpOnly: true, secure, sameSite: "strict", path: "/admin", maxAge: value ? 600 : 0,
  });
}

export async function setAdminSession(value: string) {
  // Both /admin and /api/admin need this cookie. Storefront auth never reads it.
  (await cookies()).set(sessionName, value, {
    httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: value ? sessionSeconds : 0,
  });
  await setProof("");
}

export async function endAdminSession() {
  const id = await adminSessionId();
  if (id) await pool.query("DELETE FROM admin_sessions WHERE session_id=$1", [id]);
  await setAdminSession("");
}
