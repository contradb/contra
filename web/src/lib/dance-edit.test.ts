import { describe, expect, it } from "vitest";
import { testDialect } from "@/libfigure";
import { canonicalDanceText, danceErrors, danceFormValues, newChoreographerErrors, sanitizeFiguresJson } from "./dance-edit";

describe("sanitizeFiguresJson", () => {
  it("keeps what figures hold and drops the editor's bookkeeping", () => {
    const dirty = JSON.stringify([
      { move: "swing", parameter_values: ["neighbors", "balance", 16], note: "hi", alias: "swing", $$hashKey: "object:9" },
      { move: "stand still", parameter_values: [8], progression: 1 },
    ]);
    expect(sanitizeFiguresJson(dirty)).toEqual([
      { move: "swing", parameter_values: ["neighbors", "balance", 16], note: "hi" },
      { move: "stand still", parameter_values: [8], progression: 1 },
    ]);
  });

  it("allows booleans, null and numbers among the parameters", () => {
    const json = JSON.stringify([{ move: "x", parameter_values: [true, false, null, 0.5, "s"] }]);
    expect(sanitizeFiguresJson(json)[0].parameter_values).toEqual([true, false, null, 0.5, "s"]);
  });

  it.each([
    ["not an array", `{"move": "x"}`],
    ["element not an object", `["x"]`],
    ["parameter_values not an array", `[{"parameter_values": "x"}]`],
    ["parameter_values holding an object", `[{"parameter_values": [{}]}]`],
    ["move not a string", `[{"move": 3}]`],
    ["note not a string", `[{"note": []}]`],
    ["progression not an integer", `[{"progression": "yes"}]`],
  ])("refuses %s", (_name, json) => {
    expect(() => sanitizeFiguresJson(json)).toThrow();
  });
});

describe("canonicalDanceText", () => {
  it("translates the user's dialect back into ContraDB's terms", () => {
    const figures = JSON.stringify([
      { move: "custom", parameter_values: ["darcy ravens"], note: "darcy ravens" },
      { move: "swing", parameter_values: ["neighbors", "none", 8] },
    ]);
    const result = canonicalDanceText(
      { preamble: "darcy ravens", notes: "darcy ravens", hook: "darcy ravens", figuresJson: figures },
      testDialect,
    );
    expect(result.preamble).toBe("gyre ladles");
    expect(result.notes).toBe("gyre ladles");
    expect(result.hook).toBe("gyre ladles");
    expect(JSON.parse(result.figuresJson)).toEqual([
      { move: "custom", parameter_values: ["gyre ladles"], note: "gyre ladles" },
      { move: "swing", parameter_values: ["neighbors", "none", 8] },
    ]);
  });
});

describe("danceErrors", () => {
  const ok = { title: "Call Me", startType: "improper" };
  it("accepts a good dance", () => expect(danceErrors(ok)).toEqual([]));
  it("measures the title", () => {
    expect(danceErrors({ ...ok, title: "ab" })).toEqual(["Title is too short (minimum is 3 characters)"]);
    expect(danceErrors({ ...ok, title: "x".repeat(101) })).toEqual(["Title is too long (maximum is 100 characters)"]);
  });
  it("wants a formation", () => {
    expect(danceErrors({ ...ok, startType: "" })).toEqual(["Start type is too short (minimum is 1 character)"]);
  });
  it("counts characters, not UTF-16 units", () => {
    expect(danceErrors({ ...ok, title: "😀".repeat(100) })).toEqual([]);
  });
});

describe("newChoreographerErrors", () => {
  it("accepts a proper name", () => expect(newChoreographerErrors("Cary Ravitz")).toEqual([]));
  it("wants at least 4 characters", () => {
    expect(newChoreographerErrors("Al")).toEqual(["Choreographer name is too short (minimum is 4 characters)"]);
    expect(newChoreographerErrors("")).toEqual(["Choreographer name is too short (minimum is 4 characters)"]);
  });
  it("allows at most 100", () => {
    expect(newChoreographerErrors("x".repeat(101))).toEqual(["Choreographer name is too long (maximum is 100 characters)"]);
  });
});

describe("danceFormValues", () => {
  it("reads the bracketed field names Rails used", () => {
    const form = new FormData();
    form.set("dance[title]", "T");
    form.set("dance[choreographer_name]", "C");
    form.set("dance[publish]", "off");
    const values = danceFormValues(form);
    expect(values).toMatchObject({ title: "T", choreographerName: "C", publish: "off", hook: "" });
  });
  it("treats an unknown sharing level as 'all'", () => {
    const form = new FormData();
    form.set("dance[publish]", "bogus");
    expect(danceFormValues(form).publish).toBe("all");
  });
});
