import { describe, expect, test } from "vitest";
import {
  MatchSet,
  abut,
  abuts,
  allEmptyMatches,
  allFiguresMatch,
  indexesOf,
  lastOf,
  searchMatch,
} from "./search-match";

describe("searchMatch", () => {
  test("rejects nonsense", () => {
    expect(() => searchMatch(0, 0)).toThrow();
    expect(() => searchMatch(8, 8)).toThrow();
    expect(() => searchMatch(-1, 8)).toThrow();
    expect(() => searchMatch(0, 8, -1)).toThrow();
  });

  test("a run covers consecutive figures, wrapping around the end of the dance", () => {
    expect(indexesOf(searchMatch(2, 8))).toEqual([2]);
    expect(indexesOf(searchMatch(6, 8, 4))).toEqual([6, 7, 0, 1]);
    expect(indexesOf(searchMatch(3, 8, 0))).toEqual([]);
    expect(lastOf(searchMatch(6, 8, 4))).toBe(1);
    expect(lastOf(searchMatch(0, 8, 0))).toBe(7);
  });

  test("runs abut when one starts where the other ends", () => {
    expect(abuts(searchMatch(2, 8), searchMatch(3, 8))).toBe(true);
    expect(abuts(searchMatch(7, 8), searchMatch(0, 8))).toBe(true);
    expect(abuts(searchMatch(2, 8), searchMatch(4, 8))).toBe(false);
    expect(abut(searchMatch(7, 8), searchMatch(0, 8, 2))).toEqual(searchMatch(7, 8, 3));
    expect(abut(searchMatch(2, 8), searchMatch(4, 8))).toBeNull();
  });

  test("an empty run abuts whatever starts at its position", () => {
    expect(abut(searchMatch(3, 8, 0), searchMatch(3, 8))).toEqual(searchMatch(3, 8));
    expect(abut(searchMatch(3, 8, 0), searchMatch(4, 8))).toBeNull();
  });
});

describe("MatchSet", () => {
  const a = searchMatch(1, 8);
  const b = searchMatch(2, 8);
  const ab = searchMatch(1, 8, 2);

  test("holds runs by value", () => {
    const set = new MatchSet([a, searchMatch(1, 8)]);
    expect(set.size).toBe(1);
    expect(set.has(searchMatch(1, 8))).toBe(true);
    expect(set.has(ab)).toBe(false);
  });

  test("union, intersection and difference", () => {
    const left = new MatchSet([a, b]);
    const right = new MatchSet([b, ab]);
    expect([...left.union(right)]).toEqual([a, b, ab]);
    expect([...left.intersection(right)]).toEqual([b]);
    expect([...left.difference(right)]).toEqual([a]);
  });

  test("indexes lists every covered figure once, in order", () => {
    expect(new MatchSet([searchMatch(6, 8, 3), b, searchMatch(7, 8)]).indexes()).toEqual([0, 2, 6, 7]);
  });

  test("diced splits runs into single figures", () => {
    expect([...new MatchSet([ab]).diced()]).toEqual([a, b]);
  });

  test("allFiguresMatch and allEmptyMatches", () => {
    expect(allFiguresMatch(3).indexes()).toEqual([0, 1, 2]);
    expect(allFiguresMatch(0).size).toBe(0);
    expect(allEmptyMatches(3).size).toBe(3);
    expect(allEmptyMatches(3).indexes()).toEqual([]);
  });
});
