import { describe, expect, it } from "vitest";
import { danceChoices, matchingDances, programFormValues, programTitleErrors } from "./program-edit";

function form(entries: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(entries)) data.set(name, value);
  return data;
}

describe("programFormValues", () => {
  it("reads the title and the rows, in order", () => {
    const values = programFormValues(
      form({
        "program[title]": "Friday night",
        "program[activities_attributes][1][text]": "break",
        "program[activities_attributes][1][dance_id]": "",
        "program[activities_attributes][0][text]": "",
        "program[activities_attributes][0][dance_id]": "42",
        "program[activities_attributes][2][text]": "waltz",
        "program[activities_attributes][2][dance_id]": "7",
      }),
    );
    expect(values).toEqual({
      title: "Friday night",
      activities: [
        { text: "", danceId: 42 },
        { text: "break", danceId: null },
        { text: "waltz", danceId: 7 },
      ],
    });
  });

  it("drops rows with neither a dance nor any text", () => {
    const values = programFormValues(
      form({
        "program[title]": "x",
        "program[activities_attributes][0][text]": "  ",
        "program[activities_attributes][0][dance_id]": "",
        "program[activities_attributes][1][text]": "",
        "program[activities_attributes][1][dance_id]": "5",
      }),
    );
    expect(values.activities).toEqual([{ text: "", danceId: 5 }]);
  });

  it("makes nothing of a dance id that isn't a number", () => {
    const values = programFormValues(
      form({ "program[activities_attributes][0][text]": "x", "program[activities_attributes][0][dance_id]": "1; drop" }),
    );
    expect(values.activities).toEqual([{ text: "x", danceId: null }]);
  });

  it("copes with a form with no title or rows", () => {
    expect(programFormValues(new FormData())).toEqual({ title: "", activities: [] });
  });
});

describe("programTitleErrors", () => {
  it("wants 4 to 100 characters", () => {
    expect(programTitleErrors("abc")).toEqual(["Title is too short (minimum is 4 characters)"]);
    expect(programTitleErrors("abcd")).toEqual([]);
    expect(programTitleErrors("x".repeat(100))).toEqual([]);
    expect(programTitleErrors("x".repeat(101))).toEqual(["Title is too long (maximum is 100 characters)"]);
  });
});

describe("danceChoices", () => {
  it("labels dances 'title by choreographer', telling twins apart by id", () => {
    const choices = danceChoices([
      { id: 1, title: "Call Me", choreographer: "Cary Ravitz" },
      { id: 2, title: "Call Me", choreographer: "Cary Ravitz" },
      { id: 3, title: "Call Me", choreographer: "Cary Ravitz" },
      { id: 4, title: "Rendezvous", choreographer: "Al Olson" },
    ]);
    expect(choices.map((c) => c.displayText)).toEqual([
      "Call Me by Cary Ravitz",
      "Call Me by Cary Ravitz (#2)",
      "Call Me by Cary Ravitz (#3)",
      "Rendezvous by Al Olson",
    ]);
  });
});

describe("matchingDances", () => {
  const choices = danceChoices([
    { id: 1, title: "Call Me", choreographer: "Cary Ravitz" },
    { id: 2, title: "Rendezvous", choreographer: "Al Olson" },
    { id: 3, title: "Bonnie Hey", choreographer: "Cary Ravitz" },
  ]);
  it("matches anywhere in the label, ignoring case", () => {
    expect(matchingDances(choices, "RAVITZ").map((c) => c.id)).toEqual([1, 3]);
    expect(matchingDances(choices, "ndez").map((c) => c.id)).toEqual([2]);
  });
  it("wants at least two characters", () => {
    expect(matchingDances(choices, "c")).toEqual([]);
    expect(matchingDances(choices, " ")).toEqual([]);
  });
  it("stops at the limit", () => {
    expect(matchingDances(choices, "by", 1)).toHaveLength(1);
  });
});
