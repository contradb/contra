import { renderHook } from "@testing-library/react-hooks"
import useBreakpoint from "use-breakpoint"

import useBootstrap3Breakpoint, {
  Breakpoint,
} from "../../app/javascript/use-bootstrap3-breakpoint"

jest.mock("use-breakpoint", () => ({
  __esModule: true,
  default: jest.fn(),
}))

const mockedUseBreakpoint = useBreakpoint as jest.Mock

describe("useBootstrap3Breakpoint", () => {
  it.each([
    ["xs", Breakpoint.Xs],
    ["sm", Breakpoint.Sm],
    ["md", Breakpoint.Md],
    ["lg", Breakpoint.Lg],
  ])("maps the %s breakpoint to its enum", (name, expected) => {
    mockedUseBreakpoint.mockReturnValue({ breakpoint: name })

    const { result } = renderHook(() => useBootstrap3Breakpoint())

    expect(result.current).toBe(expected)
  })

  it("uses the Bootstrap 3 resolutions and defaults to xs", () => {
    mockedUseBreakpoint.mockReturnValue({ breakpoint: "xs" })

    renderHook(() => useBootstrap3Breakpoint())

    expect(mockedUseBreakpoint).toHaveBeenCalledWith(
      { xs: 0, sm: 768, md: 992, lg: 1200 },
      "xs"
    )
  })
})
