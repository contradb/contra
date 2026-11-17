import { expect, test } from "vitest";
import { missingSettings } from "./config";

const secret = "x".repeat(32);

test("development needs only the database and the session secret", () => {
  expect(missingSettings({ NODE_ENV: "development", DATABASE_URL: "postgres://x", SESSION_SECRET: secret })).toEqual([]);
  expect(missingSettings({ NODE_ENV: "development" })).toEqual(["DATABASE_URL", "SESSION_SECRET"]);
});

test("production also needs the site address, contacts and mail server", () => {
  const missing = missingSettings({ NODE_ENV: "production", DATABASE_URL: "postgres://x", SESSION_SECRET: secret });
  expect(missing).toContain("SITE_URL");
  expect(missing).toContain("DATA_MAVEN_EMAIL");
  expect(missing).toContain("SMTP_HOST");
});

test("a short session secret counts as missing", () => {
  expect(missingSettings({ NODE_ENV: "development", DATABASE_URL: "postgres://x", SESSION_SECRET: "short" })).toEqual([
    "SESSION_SECRET (at least 32 characters)",
  ]);
});
