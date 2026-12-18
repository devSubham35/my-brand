import { attachDatabasePool } from "@neon/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
});

attachDatabasePool(pool);

const database = drizzle(pool);

export default async function hello(): Promise<Response> {
  const result = await database.execute(sql`select current_database() as name`);
  const databaseName = result.rows[0]?.name;

  return Response.json({
    ok: true,
    message: "Neon Function and Postgres are connected",
    database: typeof databaseName === "string" ? databaseName : "connected",
  });
}
