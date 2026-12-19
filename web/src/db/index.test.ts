import { afterEach, beforeEach, expect, test, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  delete (globalThis as { contradbPool?: unknown }).contradbPool;
});
afterEach(() => vi.unstubAllEnvs());

test("importing the database needs no DATABASE_URL", async () => {
  vi.stubEnv("DATABASE_URL", undefined);
  await expect(import("./index")).resolves.toHaveProperty("db");
});

test("using it without a DATABASE_URL says what is missing", async () => {
  vi.stubEnv("DATABASE_URL", undefined);
  const { db } = await import("./index");
  expect(() => db.select()).toThrow("DATABASE_URL is not set");
});

test("with a DATABASE_URL it builds queries without connecting", async () => {
  vi.stubEnv("DATABASE_URL", "postgres://nobody:nothing@127.0.0.1:1/none");
  const { db, users } = await import("./index");
  expect(db.select().from(users).toSQL().sql).toContain('from "users"');
});
