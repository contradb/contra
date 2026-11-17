import { expect, test } from "vitest";
import { DEFAULT_SORT, parseSort } from "./sort";

test("no sort means newest first", () => {
  expect(parseSort("")).toEqual(DEFAULT_SORT);
  expect(DEFAULT_SORT).toEqual([{ column: "created_at", descending: true }]);
});

test("reads column names followed by A or D", () => {
  expect(parseSort("titleA")).toEqual([{ column: "title", descending: false }]);
  expect(parseSort("choreographer_nameDtitleAupdated_atD")).toEqual([
    { column: "choreographer_name", descending: true },
    { column: "title", descending: false },
    { column: "updated_at", descending: true },
  ]);
});

test("refuses anything else", () => {
  for (const bad of ["title", "titleX", "passwordA", "titleA;drop table dances", "titleA "]) {
    expect(() => parseSort(bad)).toThrow();
  }
});
