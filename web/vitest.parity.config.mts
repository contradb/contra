// Checks against output recorded from the Rails app. See scripts/parity.
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["scripts/parity/**/*.parity.ts"],
    testTimeout: 120_000,
  },
});
