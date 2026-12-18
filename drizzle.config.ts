import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

import { withVerifiedPostgresSsl } from "./src/lib/postgres-url";

config({ path: ".env.local" });

const databaseUrl = process.env.DATABASE_URL_UNPOOLED;

if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL_UNPOOLED is required. Run `neon env pull` before using Drizzle.",
  );
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: withVerifiedPostgresSsl(databaseUrl),
  },
  strict: true,
  verbose: true,
});
