import { describe, expect, it } from "vitest";
import { isRecordId } from "./ids";

describe("isRecordId", () => {
  it("accepts whole numbers that an integer column holds", () => {
    expect(isRecordId("1")).toBe(true);
    expect(isRecordId("2147483647")).toBe(true);
  });

  it("refuses anything else", () => {
    for (const text of ["", "abc", "1.5", "-1", "12a", "2147483648", "99999999999", undefined, null, 12, ["1"]]) {
      expect(isRecordId(text)).toBe(false);
    }
  });
});
