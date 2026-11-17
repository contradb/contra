import { describe, expect, test } from "vitest";
import { defaultDialect, testDialect } from "@/libfigure";
import { type Filter, type FilterEnv, type SearchableDance, matchingFigures } from "./matching-figures";

const figure = (move: string, ...parameter_values: unknown[]) => ({ move, parameter_values });

// improper: N b&s; circle left 3 places; ladles chain; half hey; P b&s; circle left 3 places, pass through
const callMe: SearchableDance = {
  title: "Call Me",
  startType: "improper",
  hook: "ladles lead a half hey",
  publish: "all",
  userId: 7,
  userName: "Jane Smith",
  choreographerName: "Cary Ravitz",
  tags: [
    { name: "verified", userId: 7 },
    { name: "verified", userId: 8 },
  ],
  figures: [
    figure("swing", "neighbors", "balance", 16),
    figure("circle", true, 270, 8),
    figure("chain", "ladles", true, "across", 8),
    figure("hey", "ladles", "", true, "half", "across", false, false, false, false, 8),
    figure("swing", "partners", "balance", 16),
    figure("circle", true, 270, 8),
    { ...figure("pass through", true, "along", 2), progression: 1 },
  ],
};

const empty: SearchableDance = { ...callMe, title: "Empty", figures: [], tags: [], hook: "" };

const env: FilterEnv = { userId: 7, dialect: defaultDialect };
const match = (filter: Filter, dance = callMe, e = env) => matchingFigures(filter, dance, e);
/** which figures matched, or null for no match */
const indexes = (filter: Filter, dance = callMe, e = env) => match(filter, dance, e)?.indexes() ?? null;
const passes = (filter: Filter, dance = callMe, e = env) => match(filter, dance, e) !== null;

describe("figure", () => {
  test("finds a move wherever it is", () => {
    expect(indexes(["figure", "swing"])).toEqual([0, 4]);
    expect(indexes(["figure", "chain"])).toEqual([2]);
    expect(indexes(["figure", "star"])).toBeNull();
  });

  test("* is any figure, in a dance that has some", () => {
    expect(indexes(["figure", "*"])).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(indexes(["figure", "*"], empty)).toBeNull();
  });

  test("parameters narrow the search, * leaves one open", () => {
    expect(indexes(["figure", "swing", "partners", "*", "*"])).toEqual([4]);
    expect(indexes(["figure", "swing", "*", "*", 16])).toEqual([0, 4]);
    expect(indexes(["figure", "swing", "*", "*", 8])).toBeNull();
    expect(indexes(["figure", "circle", "*", 270, "*"])).toEqual([1, 5]);
    expect(indexes(["figure", "circle", false, "*", "*"])).toBeNull();
  });

  test("numbers and their spellings match", () => {
    expect(indexes(["figure", "circle", "*", "270", "*"])).toEqual([1, 5]);
  });

  test("dancers match by category: neighbors finds next neighbors", () => {
    const dance = { ...callMe, figures: [figure("swing", "next neighbors", "none", 8), figure("swing", "partners", "none", 8)] };
    expect(indexes(["figure", "swing", "neighbors", "*", "*"], dance)).toEqual([0]);
    expect(indexes(["figure", "swing", "next neighbors", "*", "*"], dance)).toBeNull();
  });

  test("an alias with no parameters means the figures that go by that name", () => {
    const dance = {
      ...callMe,
      figures: [figure("do si do", "neighbors", true, 360, 8), figure("do si do", "neighbors", false, 360, 8)],
    };
    expect(indexes(["figure", "see saw"], dance)).toEqual([1]);
    expect(indexes(["figure", "do si do"], dance)).toEqual([0, 1]);
  });

  test("text parameters match on any keyword", () => {
    const dance = { ...callMe, figures: [figure("custom", "slide left to new neighbors", 4), figure("custom", "wave", 4)] };
    expect(indexes(["figure", "custom", "slide", "*"], dance)).toEqual([0]);
    expect(indexes(["figure", "custom", "wave neighbors", "*"], dance)).toEqual([0, 1]);
    expect(indexes(["figure", "custom", "", "*"], dance)).toEqual([0, 1]);
    expect(indexes(["figure", "custom", "gyre", "*"], dance)).toBeNull();
  });

  test("hey lengths: half and full exactly, or by how often the dancers meet", () => {
    const hey = (length: string) => ({
      ...callMe,
      figures: [figure("hey", "ladles", "", true, length, "across", false, false, false, false, 8)],
    });
    const lengthFilter = (length: string) => ["figure", "hey", "*", "*", "*", length];
    expect(passes(lengthFilter("half"), hey("half"))).toBe(true);
    expect(passes(lengthFilter("full"), hey("half"))).toBe(false);
    expect(passes(lengthFilter("less than half"), hey("half"))).toBe(false);
    expect(passes(lengthFilter("less than half"), hey("ladles%%1"))).toBe(true);
    expect(passes(lengthFilter("between half and full"), hey("ladles%%2"))).toBe(true);
    expect(passes(lengthFilter("between half and full"), hey("ladles%%1"))).toBe(false);
  });

  test("an unknown move is an error", () => {
    expect(() => match(["figure", "moonwalk"])).toThrow();
  });
});

describe("logic", () => {
  test("and: every subfilter passes; the figures are those matching all of them", () => {
    expect(indexes(["and", ["figure", "swing"], ["figure", "chain"]])).toEqual([]);
    expect(indexes(["and", ["figure", "swing"], ["figure", "swing", "partners", "*", "*"]])).toEqual([4]);
    expect(indexes(["and", ["figure", "swing"], ["figure", "star"]])).toBeNull();
    expect(indexes(["and"])).toEqual([]);
  });

  test("&: some figure has to match every subfilter", () => {
    expect(indexes(["&", ["figure", "swing"], ["figure", "chain"]])).toBeNull();
    expect(indexes(["&", ["figure", "pass through"], ["progression"]])).toEqual([6]);
  });

  test("or: any subfilter passes; the figures are those matching any", () => {
    expect(indexes(["or", ["figure", "chain"], ["figure", "star"], ["figure", "hey"]])).toEqual([2, 3]);
    expect(indexes(["or", ["figure", "star"]])).toBeNull();
    expect(indexes(["or"])).toBeNull();
  });

  test("no: the dance has no match at all", () => {
    expect(indexes(["no", ["figure", "star"]])).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(indexes(["no", ["figure", "swing"]])).toBeNull();
    expect(indexes(["no", ["figure", "swing"]], empty)).toEqual([]);
  });

  test("not: the figures that don't match", () => {
    expect(indexes(["not", ["figure", "swing"]])).toEqual([1, 2, 3, 5, 6]);
    expect(indexes(["not", ["figure", "*"]])).toBeNull();
  });

  test("all: every figure matches", () => {
    expect(passes(["all", ["figure", "*"]])).toBe(true);
    expect(passes(["all", ["figure", "swing"]])).toBe(false);
    expect(passes(["all", ["figure", "swing"]], empty)).toBe(true);
  });

  test("if / then / else", () => {
    expect(indexes(["if", ["figure", "hey"], ["figure", "chain"]])).toEqual([2]);
    expect(indexes(["if", ["figure", "star"], ["figure", "chain"]])).toBeNull();
    expect(indexes(["if", ["figure", "star"], ["figure", "chain"], ["figure", "hey"]])).toEqual([3]);
  });

  test("then: figures in a row", () => {
    expect(indexes(["then", ["figure", "chain"], ["figure", "hey"]])).toEqual([2, 3]);
    expect(indexes(["then", ["figure", "swing"], ["figure", "circle"]])).toEqual([0, 1, 4, 5]);
    expect(indexes(["then", ["figure", "hey"], ["figure", "chain"]])).toBeNull();
    expect(match(["then", ["figure", "swing"], ["figure", "circle"]])?.size).toBe(2);
  });

  test("then wraps from the last figure to the first", () => {
    expect(indexes(["then", ["figure", "pass through"], ["figure", "swing"]])).toEqual([0, 6]);
  });

  test("progression and progress-with", () => {
    expect(indexes(["progression"])).toEqual([6]);
    expect(indexes(["progress-with", ["figure", "pass through"]])).toEqual([6]);
    expect(indexes(["progress_with", ["figure", "swing"]])).toBeNull();
  });

  test("an unknown operator is an error", () => {
    expect(() => match(["frobnicate"])).toThrow(/not a valid operator/);
    expect(() => match(["constructor"])).toThrow(/not a valid operator/);
    expect(() => match("figure" as unknown as Filter)).toThrow();
  });
});

describe("the rest of the dance", () => {
  test("formation", () => {
    const formation = (startType: string, filter: string) => passes(["formation", filter], { ...callMe, startType });
    expect(formation("improper", "improper")).toBe(true);
    expect(formation("improper", "proper")).toBe(false);
    expect(formation("proper", "proper")).toBe(true);
    expect(formation("Becket", "Becket *")).toBe(true);
    expect(formation("Becket ccw", "Becket *")).toBe(true);
    expect(formation("Becket", "Becket cw")).toBe(true);
    expect(formation("Becket ccw", "Becket cw")).toBe(false);
    expect(formation("Becket ccw", "Becket ccw")).toBe(true);
    expect(formation("four face four", "everything else")).toBe(true);
    expect(formation("improper", "everything else")).toBe(false);
    expect(() => formation("improper", "sideways")).toThrow();
  });

  test("title, choreographer and user match parts of names, ignoring case", () => {
    expect(passes(["title", "call"])).toBe(true);
    expect(passes(["title", "zzz"])).toBe(false);
    expect(passes(["choreographer", "RAVITZ"])).toBe(true);
    expect(passes(["user", "jane"])).toBe(true);
    expect(passes(["user", "jane"], { ...callMe, userName: null })).toBe(false);
  });

  test("hook is searched as the searcher reads it, in their dialect", () => {
    expect(passes(["hook", "ladles"])).toBe(true);
    expect(passes(["hook", "ravens"])).toBe(false);
    expect(passes(["hook", "ravens"], callMe, { userId: 7, dialect: testDialect })).toBe(true);
  });

  test("publish and by-me", () => {
    expect(passes(["publish", "all"])).toBe(true);
    expect(passes(["publish", "sketchbook"])).toBe(false);
    expect(passes(["by-me"])).toBe(true);
    expect(passes(["by-me"], callMe, { userId: 8, dialect: defaultDialect })).toBe(false);
    expect(passes(["by-me"], callMe, { userId: null, dialect: defaultDialect })).toBe(false);
  });

  test("my-tag", () => {
    expect(passes(["my-tag", "verified"])).toBe(true);
    expect(passes(["my-tag", "verified"], callMe, { userId: 9, dialect: defaultDialect })).toBe(false);
    expect(passes(["my-tag", "verified"], callMe, { userId: null, dialect: defaultDialect })).toBe(false);
    expect(passes(["my-tag", "favorite"])).toBe(false);
  });

  test("compare counts matches, tags and constants", () => {
    const swings = ["count-matches", ["figure", "swing"]];
    expect(passes(["compare", swings, "=", ["constant", 2]])).toBe(true);
    expect(passes(["compare", swings, ">", ["constant", "2"]])).toBe(false);
    expect(passes(["compare", swings, "≥", ["constant", 2]])).toBe(true);
    expect(passes(["compare", ["constant", 3], "<", swings])).toBe(false);
    expect(passes(["compare", ["tag", "verified"], "=", ["constant", 2]])).toBe(true);
    expect(passes(["compare", ["tag", "favorite"], "≠", ["constant", 0]])).toBe(false);
    expect(passes(["compare", ["count-matches", ["figure", "star"]], "≤", ["constant", 0]])).toBe(true);
    expect(() => match(["compare", swings, "~", ["constant", 2]])).toThrow();
    expect(() => match(["compare", swings, "=", ["constant", "two"]])).toThrow();
  });
});
