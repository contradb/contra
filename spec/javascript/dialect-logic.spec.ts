import {
  checkedRoleRadios,
  dialectFromRows,
  gyreDisplay,
  manyToOneEntries,
  newRow,
  roleMapForPreset,
  roleRadioState,
  rowsFromServer,
  slugifyTerm,
  statusAfterEdit,
  type Row,
} from "../../app/javascript/dialect/logic"

const LARKS_ROBINS = {
  gentlespoon: "lark",
  gentlespoons: "larks",
  "first gentlespoon": "first lark",
  "second gentlespoon": "second lark",
  ladle: "robin",
  ladles: "robins",
  "first ladle": "first robin",
  "second ladle": "second robin",
}

function row(term: string, substitution: string = term): Row {
  return {
    key: `test-${term}`,
    term,
    substitution,
    baseline: substitution,
    status: "saved",
  }
}

function rowsFromMap(map: Record<string, string>): Row[] {
  return Object.entries(map).map(([term, substitution]) =>
    row(term, substitution)
  )
}

const MOVE_TERMS = ["gyre", "swing", "allemande", "gate"]
const DANCER_TERMS = [
  "gentlespoon",
  "gentlespoons",
  "first gentlespoon",
  "second gentlespoon",
  "ladle",
  "ladles",
  "first ladle",
  "second ladle",
  "neighbors",
]

describe("slugifyTerm", () => {
  it("matches the server's slug ids", () => {
    expect(slugifyTerm("first ladle")).toBe("first-ladle")
    expect(slugifyTerm("second gentlespoon")).toBe("second-gentlespoon")
    expect(slugifyTerm("Rory O'More")).toBe("rory-omore")
    expect(slugifyTerm("gentlespoons & ladles")).toBe("gentlespoons-and-ladles")
  })
})

describe("role radio state", () => {
  it("lights gentlespoons & ladles only for an empty dialect", () => {
    expect(roleRadioState([])).toEqual({
      gentlespoonsLadles: true,
      presets: {
        "gents-ladies": false,
        "larks-ravens": false,
        "larks-robins": false,
        "leads-follows": false,
        "men-women": false,
      },
    })
  })

  it("lights the preset whose eight idioms all match", () => {
    const state = roleRadioState(rowsFromMap(LARKS_ROBINS))
    expect(state.gentlespoonsLadles).toBe(false)
    expect(state.presets["larks-robins"]).toBe(true)
    expect(state.presets["gents-ladies"]).toBe(false)
    expect(state.presets["larks-ravens"]).toBe(false)
    expect(state.presets["leads-follows"]).toBe(false)
    expect(state.presets["men-women"]).toBe(false)
  })

  it("lights no radio for unusual idioms", () => {
    const state = roleRadioState([row("ladle", "ladle chicken")])
    expect(state.gentlespoonsLadles).toBe(false)
    expect(Object.values(state.presets).some(Boolean)).toBe(false)
  })

  it("unlights a preset when one of its terms is missing", () => {
    const partial = { ...LARKS_ROBINS } as Record<string, string>
    delete partial["second ladle"]
    const state = roleRadioState(rowsFromMap(partial))
    expect(state.presets["larks-robins"]).toBe(false)
  })

  it("unlights a preset when one substitution differs", () => {
    const altered = { ...LARKS_ROBINS, "second ladle": "second crow" }
    expect(roleRadioState(rowsFromMap(altered)).presets["larks-robins"]).toBe(
      false
    )
  })

  it("ignores rows whose term is not part of the preset", () => {
    const state = roleRadioState([
      ...rowsFromMap(LARKS_ROBINS),
      row("swing", "swong"),
    ])
    expect(state.presets["larks-robins"]).toBe(true)
  })

  it("builds the same role map the old radio matching used", () => {
    expect(
      roleMapForPreset({
        gentlespoon: "lark",
        gentlespoons: "larks",
        ladle: "robin",
        ladles: "robins",
      })
    ).toEqual(LARKS_ROBINS)
  })
})

describe("checkedRoleRadios", () => {
  it("lights only the clicked radio while the request is in flight", () => {
    const state = checkedRoleRadios("larks-ravens")
    expect(state.gentlespoonsLadles).toBe(false)
    expect(state.presets["larks-ravens"]).toBe(true)
    expect(Object.values(state.presets).filter(Boolean)).toHaveLength(1)
  })

  it("can light the default radio", () => {
    const state = checkedRoleRadios("gentlespoons-ladles")
    expect(state.gentlespoonsLadles).toBe(true)
    expect(Object.values(state.presets).some(Boolean)).toBe(false)
  })
})

describe("many-to-one warning", () => {
  it("lists default terms that another term maps onto", () => {
    const dialect = dialectFromRows(
      [row("gentlespoons", "ladles")],
      MOVE_TERMS,
      DANCER_TERMS
    )
    expect(manyToOneEntries(dialect, MOVE_TERMS, DANCER_TERMS)).toEqual([
      { term: "ladles", substitution: "ladles" },
      { term: "gentlespoons", substitution: "ladles" },
    ])
  })

  it("lists moves before dancers for a shared substitution", () => {
    const rows = [
      ...rowsFromMap(
        roleMapForPreset({
          gentlespoon: "lark",
          gentlespoons: "larks",
          ladle: "raven",
          ladles: "ravens",
        })
      ),
      row("gyre", "ravens"),
    ]
    const dialect = dialectFromRows(rows, MOVE_TERMS, DANCER_TERMS)
    expect(manyToOneEntries(dialect, MOVE_TERMS, DANCER_TERMS)).toEqual([
      { term: "gyre", substitution: "ravens" },
      { term: "ladles", substitution: "ravens" },
    ])
  })

  it("is empty for a one-to-one dialect", () => {
    const rows = [...rowsFromMap(LARKS_ROBINS), row("gyre", "gazey")]
    const dialect = dialectFromRows(rows, MOVE_TERMS, DANCER_TERMS)
    expect(manyToOneEntries(dialect, MOVE_TERMS, DANCER_TERMS)).toEqual([])
  })
})

describe("row substitution state", () => {
  it("reads server idioms as saved with their substitution as baseline", () => {
    const rows = rowsFromServer([{ id: 7, term: "gate", substitution: "flip" }])
    expect(rows[0]).toMatchObject({
      id: 7,
      term: "gate",
      substitution: "flip",
      baseline: "flip",
      status: "saved",
    })
  })

  it("falls back to the term when the server substitution is empty", () => {
    expect(
      rowsFromServer([{ id: 8, term: "gate", substitution: "" }])[0]
    ).toMatchObject({ substitution: "gate", baseline: "gate" })
  })

  it("creates local-only rows with substitution equal to the term", () => {
    const created = newRow("gate")
    expect(created).toMatchObject({
      term: "gate",
      substitution: "gate",
      baseline: "gate",
      status: "saved",
    })
    expect(created.id).toBeUndefined()
  })

  it("marks a changed value unsaved and a reverted value saved", () => {
    expect(statusAfterEdit("swong", "swing")).toBe("unsaved")
    expect(statusAfterEdit("swing", "swing")).toBe("saved")
  })
})

describe("gyre display", () => {
  it("falls back to gyre when there is no gyre idiom", () => {
    expect(gyreDisplay([])).toBe("gyre")
  })

  it("falls back to gyre for a blank substitution", () => {
    expect(gyreDisplay([row("gyre", "   ")])).toBe("gyre")
  })

  it("shows the saved substitution", () => {
    expect(gyreDisplay([row("gyre", "gazey")])).toBe("gazey")
  })
})
