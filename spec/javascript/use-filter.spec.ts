import { renderHook, act } from "@testing-library/react-hooks"

import useFilter from "../../app/javascript/use-filter"
import { Filter } from "../../app/javascript/filter"

const coreFilter = ["figure", "*"] as Filter

const verifiedFilter: Filter = [
  "or",
  ["compare", ["constant", 0], "<", ["tag", "verified"]],
]
const publishFilter: Filter = ["publish", "all"]

const defaultFilter: Filter = [
  "if",
  ["and", verifiedFilter, publishFilter],
  coreFilter,
]

const withTitle = (title: string): Filter => [
  "if",
  ["and", verifiedFilter, publishFilter, ["title", title]],
  coreFilter,
]

describe("useFilter", () => {
  beforeEach(() => {
    sessionStorage.clear()
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it("starts with the default filter and reports it as clear", () => {
    const { result } = renderHook(() => useFilter(coreFilter))

    expect(result.current.filter).toEqual(defaultFilter)
    expect(result.current.isFilterClear).toBe(true)
  })

  it("adds a debounced title filter", () => {
    const { result } = renderHook(() => useFilter(coreFilter))

    act(() => {
      ;(result.current.dictionary as any).setTitle("baby")
    })

    expect(result.current.isFilterClear).toBe(false)
    expect(result.current.filter).not.toEqual(withTitle("baby"))

    act(() => {
      jest.advanceTimersByTime(500)
    })

    expect(result.current.filter).toEqual(withTitle("baby"))
  })

  it("clears the filter again", () => {
    const { result } = renderHook(() => useFilter(coreFilter))

    act(() => {
      ;(result.current.dictionary as any).setTitle("baby")
      jest.advanceTimersByTime(500)
    })
    expect(result.current.isFilterClear).toBe(false)

    act(() => {
      result.current.clearFilter()
    })
    act(() => {
      jest.advanceTimersByTime(500)
    })

    expect(result.current.isFilterClear).toBe(true)
    expect(result.current.filter).toEqual(defaultFilter)
  })

  it("tracks boolean toggles immediately", () => {
    const { result } = renderHook(() => useFilter(coreFilter))

    act(() => {
      ;(result.current.dictionary as any).setVerifiedChecked(false)
    })
    expect(result.current.isFilterClear).toBe(false)
    expect(result.current.filter).toEqual([
      "if",
      ["and", ["or"], publishFilter],
      coreFilter,
    ])

    act(() => {
      ;(result.current.dictionary as any).setNotVerifiedChecked(true)
    })
    expect(result.current.filter).toEqual([
      "if",
      [
        "and",
        ["or", ["compare", ["constant", 0], "=", ["tag", "verified"]]],
        publishFilter,
      ],
      coreFilter,
    ])
  })

  it("keeps the core filter after the generated filters", () => {
    const core = ["figure", "swing"] as Filter
    const { result } = renderHook(() => useFilter(core))

    expect((result.current.filter as any[])[2]).toEqual(core)
  })
})
