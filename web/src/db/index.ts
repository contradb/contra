import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

function makePool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  return new Pool({ connectionString, max: 5 });
}

// In development, hot reloading re-evaluates this file; keep one pool.
const globalForDb = globalThis as unknown as { contradbPool?: Pool };
const pool = (globalForDb.contradbPool ??= makePool());

export const db = drizzle(pool, { schema });
export * from "./schema";
