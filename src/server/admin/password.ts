import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

export const adminPasswordHint = "Use at least 12 characters for the admin password.";

export function validNewAdminPassword(value: unknown): value is string {
  return typeof value === "string" && value.trim().length >= 12;
}

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 },
      (error, key) => error ? reject(error) : resolve(key));
  });
}

export async function hashAdminPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return ["scrypt-v1", salt, (await derive(password, salt)).toString("hex")].join(":");
}

export async function verifyAdminPassword(password: string, stored: string | null) {
  const match = /^scrypt-v1:([a-f0-9]{32}):([a-f0-9]{128})$/.exec(stored ?? "");
  const key = await derive(password, match?.[1] ?? "0".repeat(32));
  return !!match && timingSafeEqual(key, Buffer.from(match[2], "hex"));
}
