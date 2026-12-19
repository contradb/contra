import "server-only";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getEnv } from "@/env";
import * as schema from "./schema";

type Db = NodePgDatabase<typeof schema>;

// In development, hot reloading re-evaluates this file; keep one pool.
const globalForDb = globalThis as unknown as { contradbPool?: Pool };

function makeDb(): Db {
  const pool = (globalForDb.contradbPool ??= new Pool({ connectionString: getEnv("DATABASE_URL"), max: 5 }));
  return drizzle(pool, { schema });
}

let instance: Db | undefined;

/**
 * The database. It connects lazily, on first use, so that importing this file
 * (as `next build` does with every page) needs no DATABASE_URL.
 */
export const db: Db = new Proxy({} as Db, {
  get(_target, property) {
    instance ??= makeDb();
    const value = Reflect.get(instance, property, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
export * from "./schema";
