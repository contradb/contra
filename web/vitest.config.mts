import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": here("./src"),
      "server-only": here("./src/test/server-only.ts"),
    },
  },
  test: {
    // Phony values for every setting in src/env/definitions.mts.
    env: {
      DATABASE_URL: "postgres://test:test@localhost:5432/test",
      SESSION_SECRET: "test-secret-test-secret-test-secret-test",
      SESSION_COOKIE_SECURE: "false",
      SITE_URL: "http://localhost:3001",
      HELP_DESK_NAME: "Help Desk",
      HELP_DESK_EMAIL: "help@example.com",
      CODER_NAME: "Coder",
      CODER_EMAIL: "coder@example.com",
      DATA_MAVEN_NAME: "Data Maven",
      DATA_MAVEN_EMAIL: "maven@example.com",
      MAIL_FROM: "contradb@example.com",
      MAIL_TO_CONSOLE: "true",
      SMTP_HOST: "smtp.example.com",
      SMTP_PORT: "587",
      SMTP_USER: "",
      SMTP_PASSWORD: "",
    },
    include: ["src/**/*.test.{ts,tsx,js,mts}"],
    setupFiles: ["./src/test/setup.ts"],
  },
});
