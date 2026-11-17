import { describe, expect, test } from "vitest";
import { testDialect } from "@/libfigure";
import {
  DialectReverser,
  figureTranslateTextIntoDialect,
  figureTranslateTextOutOfDialect,
  shoulderRoundDialect,
} from "./dialect";

describe("DialectReverser", () => {
  const reverser = new DialectReverser(testDialect);

  test.each([
    ["larks", "gentlespoons"],
    ["first lark lark almond gentlespoon", "first gentlespoon gentlespoon allemande gentlespoon"],
    ["larksandravens larksandravens", "larksandravens larksandravens"],
    ["raven.raven-raven;raven,raven(raven)", "ladle.ladle-ladle;ladle,ladle(ladle)"],
    ["Larks and ravens.", "Gentlespoons and ladles."],
    ["California twirl", "California twirl"],
    ["california Twirl", "california Twirl"],
    ["sliding doors", "Rory O'More"],
    ["Sliding doors", "Rory O'More"],
  ])("reverses %j to %j", (input, expected) => {
    expect(reverser.reverse(input)).toEqual(expected);
  });

  test("blank text becomes the empty string", () => {
    expect(reverser.reverse(null)).toEqual("");
    expect(reverser.reverse("  ")).toEqual("");
  });

  test("works with %S", () => {
    expect(new DialectReverser(shoulderRoundDialect).reverse("left shoulder round")).toEqual("left gyre");
  });

  test("works with an upper case substitution", () => {
    const upper = new DialectReverser({ moves: { gentlespoons: "M" }, dancers: {} });
    expect(upper.reverse("m")).toEqual("gentlespoons");
  });

  test("substitutions are matched literally, not as regexp syntax", () => {
    const tricky = new DialectReverser({ dancers: { ladles: "ravens" }, moves: { slice: "y*arn" } });
    expect(tricky.reverse("ravens y*arn yarn")).toEqual("ladles slice yarn");
  });

  test("an empty dialect changes nothing", () => {
    expect(new DialectReverser({ moves: {}, dancers: {} }).reverse("ravens")).toEqual("ravens");
  });

  test("longer substitutions win over their prefixes", () => {
    expect(reverser.reverse("second raven")).toEqual("second ladle");
    expect(reverser.reverse("form a short wavy line")).toEqual("form an ocean wave");
  });
});

describe("translating a figure's free text", () => {
  const custom = { move: "custom", parameter_values: ["ladles gyre", 8], note: "then gentlespoons allemande" };

  test("into the dialect", () => {
    expect(figureTranslateTextIntoDialect(custom, testDialect)).toEqual({
      move: "custom",
      parameter_values: ["ravens darcy", 8],
      note: "then larks almond",
    });
  });

  test("and back out again", () => {
    const translated = figureTranslateTextIntoDialect(custom, testDialect);
    expect(figureTranslateTextOutOfDialect(translated, new DialectReverser(testDialect))).toEqual(custom);
  });

  test("leaves menu parameters alone", () => {
    const swing = { move: "swing", parameter_values: ["neighbors", "none", 8] };
    expect(figureTranslateTextIntoDialect(swing, testDialect)).toEqual(swing);
  });

  test("refuses a dialect whose text is already translated", () => {
    expect(() => figureTranslateTextIntoDialect(custom, { ...testDialect, text_in_dialect: true })).toThrow();
  });
});
