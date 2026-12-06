import * as React from "react"
import { render, fireEvent } from "@testing-library/react"

import ProgramActivitiesEditor from "../../app/javascript/program-editor/program-activities-editor"

const dances = [
  { title: "Box the Gnat Contra", choreographer: "Bob", id: 1 },
  { title: "Call Me", choreographer: "Ann", id: 2 },
]

const rowText = (container: HTMLElement, index: number): string =>
  container.querySelector<HTMLInputElement>(
    `input[name="program[activities_attributes][${index}][text]"]`
  )?.value ?? ""

describe("ProgramActivitiesEditor", () => {
  it("renders the old field names and row ids", () => {
    const { container } = render(
      <ProgramActivitiesEditor
        activities={[{ text: "waltz" }, { dance_id: 1 }]}
        dances={dances}
      />
    )

    expect(container.querySelectorAll(".activity-row")).toHaveLength(2)
    expect(container.querySelector("#activity-row-0")).toBeInTheDocument()
    expect(container.querySelector("#activity-row-1")).toBeInTheDocument()

    expect(rowText(container, 0)).toBe("waltz")
    expect(
      container.querySelector<HTMLInputElement>(
        'input[name="program[activities_attributes][1][dance_id]"]'
      )?.value
    ).toBe("1")
    expect(
      container.querySelector<HTMLInputElement>("#activivty-1-dance")?.value
    ).toBe("Box the Gnat Contra by Bob")
    expect(
      container.querySelector<HTMLInputElement>("#activivty-0-selected")
    ).not.toBeChecked()
  })

  it("appends a row, selects only it, and reindexes", () => {
    const { container, getByTitle } = render(
      <ProgramActivitiesEditor
        activities={[{ text: "waltz" }]}
        dances={dances}
      />
    )

    fireEvent.click(getByTitle("add row"))

    expect(container.querySelectorAll(".activity-row")).toHaveLength(2)
    expect(rowText(container, 0)).toBe("waltz")
    expect(rowText(container, 1)).toBe("")
    expect(
      container.querySelector<HTMLInputElement>("#activivty-0-selected")
    ).not.toBeChecked()
    expect(
      container.querySelector<HTMLInputElement>("#activivty-1-selected")
    ).toBeChecked()
  })

  it("moves selected rows and reindexes the field names", () => {
    const { container, getByTitle } = render(
      <ProgramActivitiesEditor
        activities={[{ text: "a" }, { text: "b" }, { text: "c" }]}
        dances={dances}
      />
    )

    fireEvent.click(container.querySelector("#activivty-2-selected")!)
    fireEvent.click(getByTitle("move up"))

    expect([0, 1, 2].map((index) => rowText(container, index))).toEqual([
      "a",
      "c",
      "b",
    ])
    expect(
      container.querySelector<HTMLInputElement>("#activivty-1-selected")
    ).toBeChecked()
  })

  it("deletes selected rows after confirming", () => {
    const confirm = jest.spyOn(window, "confirm").mockReturnValue(true)
    const { container, getByTitle } = render(
      <ProgramActivitiesEditor
        activities={[{ text: "a" }, { text: "b" }, { text: "c" }]}
        dances={dances}
      />
    )

    fireEvent.click(container.querySelector("#activivty-0-selected")!)
    fireEvent.click(container.querySelector("#activivty-2-selected")!)
    fireEvent.click(getByTitle("delete selected"))

    expect(confirm).toHaveBeenCalledWith("Delete 2 rows?")
    expect(container.querySelectorAll(".activity-row")).toHaveLength(1)
    expect(rowText(container, 0)).toBe("b")
    confirm.mockRestore()
  })

  it("leaves the delete button disabled when nothing is selected", () => {
    const { getByTitle } = render(
      <ProgramActivitiesEditor activities={[{ text: "a" }]} dances={dances} />
    )
    expect(getByTitle("delete selected")).toBeDisabled()
    expect(getByTitle("move up")).toBeDisabled()
  })

  it("sets the hidden dance id when a dance is picked and clears it when typing", () => {
    const { container } = render(
      <ProgramActivitiesEditor activities={[{}]} dances={dances} />
    )
    const input =
      container.querySelector<HTMLInputElement>("#activivty-0-dance")!
    const hidden = () =>
      container.querySelector<HTMLInputElement>(
        'input[name="program[activities_attributes][0][dance_id]"]'
      )!

    fireEvent.change(input, { target: { value: "Box" } })
    fireEvent.click(container.querySelector(".angucomplete-row")!)

    expect(hidden().value).toBe("1")
    expect(input.value).toBe("Box the Gnat Contra by Bob")

    fireEvent.change(input, { target: { value: "Box the Gnat" } })
    expect(hidden().value).toBe("")
  })
})
