import * as React from "react"
import { fireEvent, render, screen } from "@testing-library/react"
import {
  EllipsisToggle,
  FigureSearchExEditorExtras,
} from "../../app/javascript/figure-search-ex-editor-extras"
import { FigureSearchEx } from "../../app/javascript/search-ex"

describe("EllipsisToggle", () => {
  it("is disabled and gray when there are no figure parameters to show", () => {
    const setChecked = jest.fn()
    render(
      <EllipsisToggle checked={true} disabled={true} setChecked={setChecked} />
    )

    const button = screen.getByRole("button")
    expect(button).toBeDisabled()
    expect(button).toHaveClass("btn-default")
    expect(button).not.toHaveClass("btn-primary")

    fireEvent.click(button)
    expect(setChecked).not.toHaveBeenCalled()
  })

  it("is enabled and active when figure parameters are shown", () => {
    const setChecked = jest.fn()
    render(
      <EllipsisToggle checked={true} disabled={false} setChecked={setChecked} />
    )

    const button = screen.getByRole("button")
    expect(button).toBeEnabled()
    expect(button).toHaveClass("btn-primary")
    expect(button).not.toHaveClass("btn-default")

    fireEvent.click(button)
    expect(setChecked).toHaveBeenCalledWith(false)
  })

  it("is only enabled once a specific figure is selected", () => {
    const setSearchEx = jest.fn()
    const { rerender } = render(
      <table>
        <tbody>
          <FigureSearchExEditorExtras
            searchEx={new FigureSearchEx({ move: "*" })}
            setSearchEx={setSearchEx}
          />
        </tbody>
      </table>
    )
    expect(screen.getByRole("button")).toBeDisabled()

    rerender(
      <table>
        <tbody>
          <FigureSearchExEditorExtras
            searchEx={new FigureSearchEx({ move: "swing" })}
            setSearchEx={setSearchEx}
          />
        </tbody>
      </table>
    )
    expect(screen.getByRole("button")).toBeEnabled()
  })
})
