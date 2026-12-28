import { adminPasswordHint, validNewAdminPassword, hashAdminPassword } from "../src/server/admin/password.ts";
import { stdin, stdout } from "node:process";

import { config } from "dotenv";
import pg from "pg";
import { z } from "zod";

import { withVerifiedPostgresSsl } from "../src/lib/postgres-url";

config({ path: ".env.local" });

const emailIndex = process.argv.indexOf("--email");
const email = z.email().parse(process.argv[emailIndex + 1]?.trim().toLowerCase());
const databaseUrl = withVerifiedPostgresSsl(z.url().parse(process.env.DATABASE_URL));

const pool = new pg.Pool({ connectionString: databaseUrl, max: 1 });

async function promptPassword(): Promise<string> {
  if (process.env.ADMIN_BOOTSTRAP_PASSWORD) {
    return z.string().refine(validNewAdminPassword, adminPasswordHint).parse(process.env.ADMIN_BOOTSTRAP_PASSWORD);
  }
  if (!stdin.isTTY || !stdin.setRawMode) {
    throw new Error("Set ADMIN_BOOTSTRAP_PASSWORD for this one command when no interactive terminal is available.");
  }
  stdout.write("New admin password (12+ characters): ");
  stdin.setRawMode(true);
  stdin.resume();
  let password = "";
  try {
    for await (const chunk of stdin) {
      const value = String(chunk);
      if (value === "\r" || value === "\n") break;
      if (value === "\u0003") throw new Error("Cancelled.");
      if (value === "\u007f") password = password.slice(0, -1);
      else password += value;
    }
  } finally {
    stdin.setRawMode(false);
    stdin.pause();
    stdout.write("\n");
  }
  return z.string().refine(validNewAdminPassword, adminPasswordHint).parse(password);
}

try {
  const passwordHash = await hashAdminPassword(await promptPassword());
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO admins (email,password_hash,active) VALUES ($1,$2,true)
       ON CONFLICT (email) DO UPDATE SET password_hash=$2,active=true,auth_user_id=NULL,
         invitation_hash=NULL,invitation_expires_at=NULL,updated_at=now() RETURNING id`,
      [email, passwordHash],
    );
    await client.query("DELETE FROM admin_sessions WHERE admin_id=$1", [rows[0].id]);
    await client.query("DELETE FROM admin_codes WHERE admin_id=$1", [rows[0].id]);
    await client.query("COMMIT");
    console.log("Admin access enabled for " + email);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}
