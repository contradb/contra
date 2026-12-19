// Refuses (exit 1) unless the environment has every setting that
// src/env/definitions.mts registers. Run it before starting the server:
//
//   node scripts/check-env.mjs && node server.js
//
// Node runs the TypeScript definitions directly. The release tarball carries
// this script and those two files at these same paths.
import { listUnsetEnvs } from "../src/env/core.mts";
import "../src/env/definitions.mts";

const unset = listUnsetEnvs();
if (unset.length > 0) {
  console.error("These settings are missing from the environment (see .env.example):\n");
  for (const { name, doc } of unset) console.error(`  ${name}: ${doc}`);
  process.exit(1);
}
