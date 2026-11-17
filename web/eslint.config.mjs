import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // libfigure's files only load correctly through its index.js.
    ignores: ["src/libfigure/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/libfigure/*", "**/libfigure/*"],
              message: 'Import from "@/libfigure" instead.',
            },
          ],
        },
      ],
    },
  },
  {
    // libfigure predates this app and keeps its own style: it names every
    // parameter it destructures, and asserts with `condition || throw_up()`.
    files: ["src/libfigure/*.js"],
    rules: {
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-unused-expressions": "off",
    },
  },
  {
    // The search page's code also predates this app. It leans on `any` where
    // libfigure used to be untyped, and writes `condition && effect()`.
    files: ["src/search/**"],
    rules: {
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-expressions": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { args: "none" }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
