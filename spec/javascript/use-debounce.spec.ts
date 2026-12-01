import { renderHook, act } from "@testing-library/react-hooks"

import useDebounce from "../../app/javascript/use-debounce"

describe("useDebounce", () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => jest.useRealTimers())

  it("returns the initial value immediately", () => {
    const { result } = renderHook(() => useDebounce("a"))
    expect(result.current).toBe("a")
  })

  it("only publishes a new value after the delay", () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value),
      { initialProps: { value: "a" } }
    )

    rerender({ value: "b" })
    expect(result.current).toBe("a")

    act(() => {
      jest.advanceTimersByTime(499)
    })
    expect(result.current).toBe("a")

    act(() => {
      jest.advanceTimersByTime(1)
    })
    expect(result.current).toBe("b")
  })

  it("uses a custom delay", () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, { delay: 100 }),
      { initialProps: { value: "a" } }
    )

    rerender({ value: "b" })
    act(() => {
      jest.advanceTimersByTime(99)
    })
    expect(result.current).toBe("a")

    act(() => {
      jest.advanceTimersByTime(1)
    })
    expect(result.current).toBe("b")
  })

  it("cancels a pending update when the value changes again", () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value),
      { initialProps: { value: "a" } }
    )

    rerender({ value: "b" })
    act(() => {
      jest.advanceTimersByTime(300)
    })
    rerender({ value: "c" })
    act(() => {
      jest.advanceTimersByTime(500)
    })

    expect(result.current).toBe("c")
  })

  it("does not bounce the first run when asked not to", () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, { bouncyFirstRun: false, delay: 100 }),
      { initialProps: { value: "a" } }
    )

    rerender({ value: "b" })
    act(() => {
      jest.advanceTimersByTime(100)
    })

    expect(result.current).toBe("b")
  })
})
