import { expect, test } from "vitest";
import { emailErrors, nameErrors, normalizeEmail, passwordErrors } from "./user-validation";

test("emails are trimmed and lower-cased", () => {
  expect(normalizeEmail("  Jane@Example.COM ")).toEqual("jane@example.com");
});

test("email must look like one", () => {
  expect(emailErrors("jane@example.com")).toEqual([]);
  expect(emailErrors("")).toEqual(["Email can't be blank"]);
  expect(emailErrors("jane")).toEqual(["Email is invalid"]);
  expect(emailErrors("jane@@example.com")).toEqual(["Email is invalid"]);
});

test("names are 4 to 100 characters, without slashes", () => {
  expect(nameErrors("Jane Smith")).toEqual([]);
  expect(nameErrors("Jan")).toEqual(["Name is too short (minimum is 4 characters)"]);
  expect(nameErrors("x".repeat(101))).toEqual(["Name is too long (maximum is 100 characters)"]);
  expect(nameErrors("https://spam.example")).toEqual(["Name must not contain the character '/'"]);
});

test("passwords are 8 to 72 characters and typed the same twice", () => {
  expect(passwordErrors("abc123xyz", "abc123xyz")).toEqual([]);
  expect(passwordErrors("", "")).toEqual(["Password can't be blank"]);
  expect(passwordErrors("short", "short")).toEqual(["Password is too short (minimum is 8 characters)"]);
  expect(passwordErrors("x".repeat(73), "x".repeat(73))).toEqual(["Password is too long (maximum is 72 characters)"]);
  expect(passwordErrors("abc123xyz", "abc123xyz!")).toEqual(["Password confirmation doesn't match Password"]);
});
