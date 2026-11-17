// @vitest-environment jsdom
import { describe, it, expect } from "vitest"
import { sortByParam } from "./dance-table"

describe("sortByParam", () => {
  it("works", () => {
    const sortBy = [
      { id: "title" },
      { id: "choreographer_name", desc: false },
      { id: "hook", desc: true },
    ]
    expect(sortByParam(sortBy)).toBe("titleAchoreographer_nameAhookD")
  })
})
