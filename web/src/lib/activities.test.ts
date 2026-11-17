import { describe, expect, it } from "vitest";
import {
  type EditActivity,
  addRow,
  checkedCount,
  deleteChecked,
  deselectAll,
  moveCheckedDown,
  moveCheckedToBottom,
  moveCheckedToTop,
  moveCheckedUp,
  moveRow,
  selectAll,
} from "./activities";

/** rows named by letters; capital letters are ticked */
const rows = (letters: string): EditActivity[] =>
  [...letters].map((letter, key) => ({
    key,
    text: letter.toLowerCase(),
    danceId: null,
    checked: letter !== letter.toLowerCase(),
  }));
const letters = (list: EditActivity[]) => list.map((row) => (row.checked ? row.text.toUpperCase() : row.text)).join("");

describe("ticking", () => {
  it("counts, selects and deselects", () => {
    expect(checkedCount(rows("aBcD"))).toBe(2);
    expect(letters(selectAll(rows("abc")))).toBe("ABC");
    expect(letters(deselectAll(rows("ABc")))).toBe("abc");
  });
});

describe("addRow", () => {
  it("adds a blank row at the end and ticks only it", () => {
    const result = addRow(rows("aB"), 9);
    expect(result.map((row) => row.checked)).toEqual([false, false, true]);
    expect(result[2]).toEqual({ key: 9, text: "", danceId: null, checked: true });
  });
});

describe("deleteChecked", () => {
  it("drops the ticked rows", () => expect(letters(deleteChecked(rows("aBcDe")))).toBe("ace"));
});

describe("to the top and bottom", () => {
  it("keeps the order within each group", () => {
    expect(letters(moveCheckedToTop(rows("aBcDe")))).toBe("BDace");
    expect(letters(moveCheckedToBottom(rows("aBcDe")))).toBe("aceBD");
  });
});

describe("up and down", () => {
  it("moves a ticked row up one place", () => expect(letters(moveCheckedUp(rows("abCd"), 1.5))).toBe("aCbd"));
  it("moves a ticked row down one place", () => expect(letters(moveCheckedDown(rows("aBcd"), 1.5))).toBe("acBd"));
  it("moves ticked rows up together, even when separated", () => {
    expect(letters(moveCheckedUp(rows("abCdEf"), 1.5))).toBe("aCbEdf");
  });
  it("moves ticked rows down together", () => {
    expect(letters(moveCheckedDown(rows("aBcDef"), 1.5))).toBe("acBeDf");
  });
  it("moves a block of neighbours as one", () => {
    expect(letters(moveCheckedUp(rows("abCDe"), 1.5))).toBe("aCDbe");
    expect(letters(moveCheckedDown(rows("aBCde"), 1.5))).toBe("adBCe");
  });
  it("leaves rows already at the edge", () => {
    expect(letters(moveCheckedUp(rows("ABc"), 1.5))).toBe("ABc");
    expect(letters(moveCheckedDown(rows("aBC"), 1.5))).toBe("aBC");
  });
  it("does nothing when nothing is ticked", () => {
    expect(letters(moveCheckedUp(rows("abc"), 1.5))).toBe("abc");
    expect(letters(moveCheckedDown(rows("abc"), 1.5))).toBe("abc");
  });
  it("refuses a negative distance", () => {
    expect(() => moveCheckedUp(rows("a"), -1)).toThrow();
    expect(() => moveCheckedDown(rows("a"), -1)).toThrow();
  });
  it("doesn't change its input", () => {
    const before = rows("abC");
    moveCheckedUp(before, 1.5);
    expect(letters(before)).toBe("abC");
  });
});

describe("moveRow", () => {
  it("drops a row where another was", () => {
    expect(letters(moveRow(rows("abcd"), 0, 2))).toBe("bcad");
    expect(letters(moveRow(rows("abcd"), 3, 1))).toBe("adbc");
  });
  it("ignores nonsense", () => {
    const before = rows("abc");
    expect(moveRow(before, 1, 1)).toBe(before);
    expect(moveRow(before, 1, 7)).toBe(before);
    expect(moveRow(before, -1, 1)).toBe(before);
  });
});
