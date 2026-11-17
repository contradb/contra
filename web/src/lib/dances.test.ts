import { describe, expect, test } from "vitest";
import { isReadable, isSearchable, isWritable } from "./dances";

const owner = { id: 7, admin: false };
const stranger = { id: 8, admin: false };
const admin = { id: 9, admin: true };
const dance = (publish: number) => ({ publish, userId: owner.id });
const [OFF, SKETCHBOOK, ALL] = [0, 1, 2];

describe("isReadable", () => {
  test("published and sketchbook dances are open to everyone", () => {
    for (const publish of [SKETCHBOOK, ALL]) {
      for (const viewer of [null, stranger, owner, admin]) {
        expect(isReadable(dance(publish), viewer)).toBe(true);
      }
    }
  });

  test("private dances are open only to their owner and admins", () => {
    expect(isReadable(dance(OFF), null)).toBe(false);
    expect(isReadable(dance(OFF), stranger)).toBe(false);
    expect(isReadable(dance(OFF), owner)).toBe(true);
    expect(isReadable(dance(OFF), admin)).toBe(true);
  });
});

describe("isSearchable", () => {
  test("published dances are listed for everyone", () => {
    for (const viewer of [null, stranger, owner, admin]) {
      expect(isSearchable(dance(ALL), viewer)).toBe(true);
    }
  });

  test("sketchbook dances are listed only where asked for, or for their owner", () => {
    expect(isSearchable(dance(SKETCHBOOK), null)).toBe(false);
    expect(isSearchable(dance(SKETCHBOOK), stranger)).toBe(false);
    expect(isSearchable(dance(SKETCHBOOK), stranger, { sketchbook: true })).toBe(true);
    expect(isSearchable(dance(SKETCHBOOK), null, { sketchbook: true })).toBe(true);
    expect(isSearchable(dance(SKETCHBOOK), owner)).toBe(true);
    expect(isSearchable(dance(SKETCHBOOK), admin)).toBe(true);
  });

  test("private dances are listed only for their owner and admins", () => {
    expect(isSearchable(dance(OFF), null, { sketchbook: true })).toBe(false);
    expect(isSearchable(dance(OFF), stranger, { sketchbook: true })).toBe(false);
    expect(isSearchable(dance(OFF), owner)).toBe(true);
    expect(isSearchable(dance(OFF), admin)).toBe(true);
  });
});

test("isWritable: owner and admins only", () => {
  expect(isWritable(dance(ALL), null)).toBe(false);
  expect(isWritable(dance(ALL), stranger)).toBe(false);
  expect(isWritable(dance(ALL), owner)).toBe(true);
  expect(isWritable(dance(ALL), admin)).toBe(true);
});
