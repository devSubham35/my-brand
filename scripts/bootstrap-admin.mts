import { stdin, stdout } from "node:process";

import { config } from "dotenv";
import pg from "pg";
import { z } from "zod";

import { withVerifiedPostgresSsl } from "../src/lib/postgres-url";

config({ path: ".env.local" });

const emailIndex = process.argv.indexOf("--email");
const email = z.email().parse(process.argv[emailIndex + 1]?.trim().toLowerCase());
const databaseUrl = withVerifiedPostgresSsl(z.url().parse(process.env.DATABASE_URL));
const authBaseUrl = z.url().parse(process.env.NEON_AUTH_BASE_URL);
const pool = new pg.Pool({ connectionString: databaseUrl, max: 1 });

async function promptPassword(): Promise<string> {
  if (process.env.ADMIN_BOOTSTRAP_PASSWORD) {
    return z.string().min(12).parse(process.env.ADMIN_BOOTSTRAP_PASSWORD);
  }
  if (!stdin.isTTY || !stdin.setRawMode) {
    throw new Error("Set ADMIN_BOOTSTRAP_PASSWORD for this one command when no interactive terminal is available.");
  }
  stdout.write("New Neon Auth password (12+ characters): ");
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
  return z.string().min(12).parse(password);
}

try {
  let user = await pool.query<{ id: string; email: string }>(
    `SELECT id,email FROM neon_auth.user WHERE lower(email)=lower($1) LIMIT 1`,
    [email],
  );
  if (!user.rows[0]) {
    const password = await promptPassword();
    const response = await fetch(`${authBaseUrl}/sign-up/email`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
        "x-neon-auth-middleware": "true",
      },
      body: JSON.stringify({ email, password, name: "Store Administrator" }),
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as
        | { code?: unknown; message?: unknown }
        | null;
      const detail =
        typeof payload?.code === "string"
          ? ` (${payload.code})`
          : typeof payload?.message === "string"
            ? ` (${payload.message})`
            : "";
      throw new Error(`Neon Auth user creation failed with status ${response.status}${detail}.`);
    }
    user = await pool.query<{ id: string; email: string }>(
      `SELECT id,email FROM neon_auth.user WHERE lower(email)=lower($1) LIMIT 1`,
      [email],
    );
  }
  const authUser = user.rows[0];
  if (!authUser) throw new Error("The Neon Auth user could not be resolved after creation.");
  const result = await pool.query<{ id: string }>(
    `INSERT INTO admins (auth_user_id,email,password_hash,active,created_at,updated_at)
     VALUES ($1,$2,NULL,true,now(),now())
     ON CONFLICT (email) DO UPDATE SET auth_user_id=EXCLUDED.auth_user_id,
       password_hash=NULL,active=true,updated_at=now()
     RETURNING id`,
    [authUser.id, authUser.email.toLowerCase()],
  );
  console.log(`Admin access enabled for ${authUser.email} (${result.rows[0]?.id}).`);
  console.log("No password was stored in the application database.");
} finally {
  await pool.end();
}
