import {
  checkedActivityCount,
  deleteSelectedActivities,
  massageDanceAutocompleteHashes,
  moveRow,
  moveSelectedActivitiesDownNIndices,
  moveSelectedActivitiesToBottom,
  moveSelectedActivitiesToTop,
  moveSelectedActivitiesUpNIndices,
} from "../../app/javascript/program-editor/helpers"

type Row = { label: string; checked: boolean }

// "b*" is row b, checked.
const rows = (...tokens: string[]): Row[] =>
  tokens.map((token) => ({
    label: token.replace("*", ""),
    checked: token.endsWith("*"),
  }))

const labels = (activities: Row[]): string[] =>
  activities.map((activity) => activity.label)

const FRACTIONAL_MOVE = 1.5

describe("program editor row movement", () => {
  describe("up by 1.5", () => {
    const up = (activities: Row[]) =>
      moveSelectedActivitiesUpNIndices(activities, FRACTIONAL_MOVE)

    it("moves one checked row up one place", () => {
      expect(labels(up(rows("a", "b*", "c")))).toEqual(["b", "a", "c"])
    })

    it("moves a checked group above the row before it", () => {
      expect(labels(up(rows("a", "b*", "c*")))).toEqual(["b", "c", "a"])
      expect(labels(up(rows("a", "b", "c*", "d*")))).toEqual([
        "a",
        "c",
        "d",
        "b",
      ])
    })

    it("leaves a checked row that is already at the top alone", () => {
      expect(labels(up(rows("a*", "b", "c")))).toEqual(["a", "b", "c"])
    })

    it("moves scattered checked rows one place each", () => {
      expect(labels(up(rows("a", "b*", "c", "d*", "e")))).toEqual([
        "b",
        "a",
        "d",
        "c",
        "e",
      ])
    })

    it("does not mutate the argument", () => {
      const original = rows("a", "b*", "c")
      up(original)
      expect(labels(original)).toEqual(["a", "b", "c"])
    })

    it("rejects negative distances", () => {
      expect(() => moveSelectedActivitiesUpNIndices(rows("a*"), -1)).toThrow(
        "Argument out of bounds"
      )
    })
  })

  describe("down by 1.5", () => {
    const down = (activities: Row[]) =>
      moveSelectedActivitiesDownNIndices(activities, FRACTIONAL_MOVE)

    it("moves one checked row down one place", () => {
      expect(labels(down(rows("a", "b*", "c")))).toEqual(["a", "c", "b"])
    })

    it("moves a checked row that is already at the top down one place", () => {
      expect(labels(down(rows("a*", "b", "c")))).toEqual(["b", "a", "c"])
    })

    it("moves scattered checked rows one place each", () => {
      expect(labels(down(rows("a", "b*", "c", "d*", "e")))).toEqual([
        "a",
        "c",
        "b",
        "e",
        "d",
      ])
    })

    // The old downward pass walks the rows backwards, so tied checked rows
    // reverse inside their group. That is the behaviour to keep.
    it("keeps the old tie order for checked rows at the bottom", () => {
      expect(labels(down(rows("a", "b*", "c*")))).toEqual(["a", "c", "b"])
    })

    it("keeps the old tie order for a checked group at the top", () => {
      expect(labels(down(rows("a*", "b*", "c")))).toEqual(["c", "b", "a"])
    })

    it("does not mutate the argument", () => {
      const original = rows("a", "b*", "c")
      down(original)
      expect(labels(original)).toEqual(["a", "b", "c"])
    })

    it("rejects negative distances", () => {
      expect(() => moveSelectedActivitiesDownNIndices(rows("a*"), -1)).toThrow(
        "Argument out of bounds"
      )
    })
  })

  describe("top and bottom", () => {
    it("moves every checked row to the top, keeping its order", () => {
      expect(
        labels(moveSelectedActivitiesToTop(rows("a*", "b", "c*")))
      ).toEqual(["a", "c", "b"])
    })

    it("moves every checked row to the bottom, keeping its order", () => {
      expect(
        labels(moveSelectedActivitiesToBottom(rows("a*", "b", "c*")))
      ).toEqual(["b", "a", "c"])
    })
  })

  describe("selection and deletion", () => {
    it("counts checked rows", () => {
      expect(checkedActivityCount(rows("a*", "b", "c*"))).toBe(2)
      expect(checkedActivityCount([])).toBe(0)
    })

    it("deletes only checked rows", () => {
      expect(labels(deleteSelectedActivities(rows("a", "b*", "c*")))).toEqual([
        "a",
      ])
      expect(labels(deleteSelectedActivities(rows("a", "b")))).toEqual([
        "a",
        "b",
      ])
    })
  })

  describe("drag and drop row order", () => {
    it("removes the row, then inserts it at the target index", () => {
      expect(labels(moveRow(rows("a", "b", "c", "d"), 0, 2))).toEqual([
        "b",
        "c",
        "a",
        "d",
      ])
      expect(labels(moveRow(rows("a", "b", "c", "d"), 3, 1))).toEqual([
        "a",
        "d",
        "b",
        "c",
      ])
    })

    it("leaves the order alone for an out of range source", () => {
      expect(labels(moveRow(rows("a", "b"), 5, 0))).toEqual(["a", "b"])
    })
  })

  describe("dance display text", () => {
    it("is title by choreographer", () => {
      const dances = massageDanceAutocompleteHashes([
        {
          title: "Trip to Lambertville",
          choreographer: "Steve Zakon-Anderson",
          id: 7,
        },
      ])
      expect(dances[0].displayText).toBe(
        "Trip to Lambertville by Steve Zakon-Anderson"
      )
    })

    it("disambiguates duplicates by appending the id", () => {
      const dances = massageDanceAutocompleteHashes([
        { title: "Delphiniums", choreographer: "Unknown", id: 4 },
        { title: "Delphiniums", choreographer: "Unknown", id: 9 },
      ])
      expect(dances.map((dance) => dance.displayText)).toEqual([
        "Delphiniums by Unknown",
        "Delphiniums by Unknown (#9)",
      ])
    })
  })
})
