import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "@/db/schema";
import { getServerEnvironment } from "@/lib/env/server";

const globalDatabase = globalThis as typeof globalThis & {
  makhanaPool?: Pool;
};

function createPool(): Pool {
  const pool = new Pool({
    connectionString: getServerEnvironment().DATABASE_URL,
    max: 5,
  });

  attachDatabasePool(pool);
  return pool;
}

export const pool = globalDatabase.makhanaPool ?? createPool();

if (process.env.NODE_ENV !== "production") {
  globalDatabase.makhanaPool = pool;
}

export const db = drizzle(pool, { schema });
