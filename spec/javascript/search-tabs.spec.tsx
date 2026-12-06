import * as React from "react"
import { render, fireEvent } from "@testing-library/react"

import SearchTabs from "../../app/javascript/search-tabs"

const makeTabs = () => [
  { name: "Dances", body: <div>dances body</div> },
  {
    name: "Figures",
    body: <div>figures body</div>,
    loading: true,
    margin: true,
  },
]

const bodiesIn = (container: HTMLElement): HTMLElement[] =>
  Array.from(container.querySelectorAll(".search-tabs ~ div")) as HTMLElement[]

describe("SearchTabs", () => {
  it("renders a button for every tab and selects the initial one", () => {
    const { getAllByRole } = render(
      <SearchTabs tabs={makeTabs()} initialIndex={0} />
    )
    const buttons = getAllByRole("button")

    expect(buttons).toHaveLength(2)
    expect(buttons[0]).toHaveTextContent("Dances")
    expect(buttons[0]).toHaveClass("selected")
    expect(buttons[1]).not.toHaveClass("selected")
  })

  it("shows only the selected tab's body", () => {
    const { container } = render(
      <SearchTabs tabs={makeTabs()} initialIndex={0} />
    )
    const bodies = bodiesIn(container)

    expect(bodies).toHaveLength(2)
    expect(bodies[0]).not.toHaveClass("hidden")
    expect(bodies[1]).toHaveClass("hidden")
  })

  it("switches the selected tab and visible body on click", () => {
    const { container, getAllByRole } = render(
      <SearchTabs tabs={makeTabs()} initialIndex={0} />
    )
    const buttons = getAllByRole("button")

    fireEvent.click(buttons[1])

    const bodies = bodiesIn(container)
    expect(bodies[0]).toHaveClass("hidden")
    expect(bodies[1]).not.toHaveClass("hidden")
    expect(buttons[1]).toHaveClass("selected")
    expect(buttons[0]).not.toHaveClass("selected")
  })

  it("honors a tab's margin option", () => {
    const { container } = render(
      <SearchTabs tabs={makeTabs()} initialIndex={0} />
    )
    const bodies = bodiesIn(container)

    expect(bodies[1]).toHaveClass("search-tab-margin")
    expect(bodies[0]).not.toHaveClass("search-tab-margin")
  })

  it("marks loading tabs and shows their spinner", () => {
    const { getByText } = render(
      <SearchTabs tabs={makeTabs()} initialIndex={0} />
    )

    const figures = getByText("Figures")
    expect(figures).toHaveClass("very-understated")
    expect(
      figures.parentElement?.querySelector(".glyphicon-repeat")
    ).toBeTruthy()

    expect(getByText("Dances")).not.toHaveClass("very-understated")
  })
})
