import { afterEach, expect, test, vi } from "vitest";
import { defineEnv, definedEnvNames, getEnv, getEnvBool, listUnsetEnvs } from "./core.mts";
import "./definitions.mts";
import { readFileSync } from "node:fs";

afterEach(() => vi.unstubAllEnvs());

test("getEnv returns the value of a registered setting", () => {
  defineEnv("TEST_ENV_GREETING", "for the test");
  vi.stubEnv("TEST_ENV_GREETING", "hello");
  expect(getEnv("TEST_ENV_GREETING")).toBe("hello");
});

test("an empty value counts as set", () => {
  defineEnv("TEST_ENV_EMPTY", "for the test");
  vi.stubEnv("TEST_ENV_EMPTY", "");
  expect(getEnv("TEST_ENV_EMPTY")).toBe("");
  expect(listUnsetEnvs().map((u) => u.name)).not.toContain("TEST_ENV_EMPTY");
});

test("a registered setting that isn't set is an error that quotes its docstring", () => {
  defineEnv("TEST_ENV_MISSING", "what it is for");
  expect(() => getEnv("TEST_ENV_MISSING")).toThrow("TEST_ENV_MISSING is not set (what it is for)");
  expect(listUnsetEnvs()).toContainEqual({ name: "TEST_ENV_MISSING", doc: "what it is for" });
});

test("an unregistered name kills the process", () => {
  const exit = vi.spyOn(process, "exit").mockImplementation((() => {
    throw new Error("exit called");
  }) as () => never);
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => getEnv("TEST_ENV_NEVER_DEFINED")).toThrow("exit called");
  expect(exit).toHaveBeenCalledWith(1);
  expect(error).toHaveBeenCalledWith(expect.stringContaining("TEST_ENV_NEVER_DEFINED"));
  exit.mockRestore();
  error.mockRestore();
});

test("defining a name twice is fine unless the docstrings differ", () => {
  defineEnv("TEST_ENV_TWICE", "same");
  expect(() => defineEnv("TEST_ENV_TWICE", "same")).not.toThrow();
  expect(() => defineEnv("TEST_ENV_TWICE", "different")).toThrow();
});

test("getEnvBool accepts only true and false", () => {
  defineEnv("TEST_ENV_FLAG", "for the test");
  vi.stubEnv("TEST_ENV_FLAG", "true");
  expect(getEnvBool("TEST_ENV_FLAG")).toBe(true);
  vi.stubEnv("TEST_ENV_FLAG", "false");
  expect(getEnvBool("TEST_ENV_FLAG")).toBe(false);
  vi.stubEnv("TEST_ENV_FLAG", "yes");
  expect(() => getEnvBool("TEST_ENV_FLAG")).toThrow('must be "true" or "false"');
});

test(".env.example mentions every setting in definitions.mts", () => {
  const example = readFileSync(new URL("../../.env.example", import.meta.url), "utf8");
  const real = definedEnvNames().filter((name) => !name.startsWith("TEST_ENV_"));
  expect(real.length).toBeGreaterThan(10);
  for (const name of real) expect(example, name).toMatch(new RegExp(`^${name}=`, "m"));
});
