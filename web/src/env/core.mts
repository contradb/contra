// The only place that reads process.env (ESLint enforces that). Everything
// else asks for a setting with getEnv("NAME"), which refuses any name that
// definitions.mts hasn't registered with defineEnv. That way the full list of
// settings the app consumes lives in one file, with a docstring for each.
//
// This file and definitions.mts are also run by plain Node, from
// scripts/check-env.mjs, so they use only erasable TypeScript syntax, import
// each other with a .mts extension, and don't import "server-only".

type Registry = Map<string, string>;

// Next can instantiate this file once per server bundle. Keep one registry.
const shared = globalThis as unknown as { contradbEnvRegistry?: Registry };
const registry: Registry = (shared.contradbEnvRegistry ??= new Map());

/** Register a setting the app reads from the environment, with a docstring. */
export function defineEnv(name: string, doc: string): void {
  const existing = registry.get(name);
  if (existing !== undefined && existing !== doc) throw new Error(`defineEnv("${name}") twice, with different docstrings`);
  registry.set(name, doc);
}

/** The value of a registered setting. Reading an unregistered name kills the process. */
export function getEnv(name: string): string {
  const doc = registry.get(name);
  if (doc === undefined) {
    console.error(`getEnv("${name}"): no defineEnv("${name}", ...) in src/env/definitions.mts`);
    process.exit(1);
  }
  const value = process.env[name];
  if (value === undefined) throw new Error(`${name} is not set (${doc})`);
  return value;
}

/** A registered setting that must be exactly "true" or "false". */
export function getEnvBool(name: string): boolean {
  const value = getEnv(name);
  if (value === "true") return true;
  if (value === "false") return false;
  throw new Error(`${name} must be "true" or "false", not "${value}"`);
}

/** Registered settings the environment doesn't have, with their docstrings. */
export function listUnsetEnvs(): { name: string; doc: string }[] {
  return [...registry].filter(([name]) => process.env[name] === undefined).map(([name, doc]) => ({ name, doc }));
}

/** Every registered setting's name. */
export function definedEnvNames(): string[] {
  return [...registry.keys()];
}
