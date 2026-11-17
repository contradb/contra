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
    include: ["src/**/*.test.{ts,tsx,js}"],
    setupFiles: ["./src/test/setup.ts"],
  },
});
