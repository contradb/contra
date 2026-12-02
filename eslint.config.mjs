// ESLint 10 flat config.
//
// Scope: the esbuild sources in `app/javascript/`, their Jest tests in
// `spec/javascript/`, and the root config files. The legacy page controllers in
// `app/assets/javascripts/` are deliberately out of scope: they predate modules
// and read everything (jQuery, angular, the libfigure names) off `window`.
import js from "@eslint/js"
import tseslint from "typescript-eslint"
import react from "eslint-plugin-react"
import reactHooks from "eslint-plugin-react-hooks"
import globals from "globals"

export default tseslint.config(
  {
    // Build output, vendored assets, coverage, and dependencies.
    ignores: [
      "app/assets/javascripts/",
      "app/assets/builds/",
      "public/packs*/",
      "public/assets/",
      "coverage/",
      "node_modules/",
      "vendor/",
      "tmp/",
      "log/",
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,
  react.configs.flat.recommended,
  react.configs.flat["jsx-runtime"],
  reactHooks.configs.flat.recommended,

  {
    // Shared settings for every linted file.
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.browser,
      },
    },
    settings: {
      // Explicit, not "detect": eslint-plugin-react 7.37 still calls the
      // removed `context.getFilename()` while auto-detecting, which throws
      // under ESLint 10. The version only gates rules (e.g. which JSX runtime
      // is assumed); keep it in step with the `react` devDependency.
      react: { version: "19.3.1" },
    },
    rules: {
      // Prettier owns formatting; ESLint only reports correctness problems.
      // The base `no-unused-vars` cannot see type-only usage, so the
      // TypeScript version of the rule is the one that runs. A leading
      // underscore marks a deliberate placeholder, e.g. an unused slot in
      // libfigure's positional destructuring.
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      // `any` is off on purpose rather than per file: the app is strict where
      // it can be, but its dynamic boundaries are untyped by design — TanStack
      // Table 9's column/table generics, the filter dictionary that `useFilter`
      // builds, the libfigure dialect/config objects parsed out of the page,
      // and the tests that reach into hook internals. Typing those is its own
      // project; until then this rule would only produce a file-by-file
      // exemption list that says the same thing.
      "@typescript-eslint/no-explicit-any": "off",
      // libfigure validates its arguments with the guard idiom
      // `condition || throw_up(...)` and `condition && acc.push(...)`.
      "@typescript-eslint/no-unused-expressions": [
        "error",
        { allowShortCircuit: true, allowTernary: true },
      ],
    },
  },

  {
    // Jest tests: `describe`/`it`/`expect`/`jest` and Node's console.
    files: ["spec/javascript/**/*.{js,jsx,ts,tsx}"],
    languageOptions: {
      globals: {
        ...globals.jest,
        ...globals.node,
      },
    },
  },

  {
    // Root config files run in Node.
    files: ["*.mjs", "*.js", "*.cjs"],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  }
)
