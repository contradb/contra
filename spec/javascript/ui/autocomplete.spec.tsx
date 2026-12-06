import * as React from "react"
import { fireEvent, render, screen } from "@testing-library/react"
import { Autocomplete } from "../../../app/javascript/ui/autocomplete"

function Harness({
  onChange,
  ...props
}: React.ComponentProps<typeof Autocomplete> & {
  onChange: (value: string) => void
}) {
  const [value, setValue] = React.useState(props.value)
  return (
    <Autocomplete
      {...props}
      value={value}
      onChange={(next) => {
        setValue(next)
        onChange(next)
      }}
    />
  )
}

describe("Autocomplete", () => {
  it("filters, highlights and selects with the angucomplete skin", () => {
    const changes: string[] = []
    render(
      <Harness
        id="dance"
        value=""
        onChange={(value) => changes.push(value)}
        options={[
          { label: "Swing by Alice", value: "1" },
          { label: "Hey by Bob", value: "2" },
        ]}
        skin="angucomplete"
        minLength={2}
      />
    )

    const input = document.getElementById("dance") as HTMLInputElement
    fireEvent.change(input, { target: { value: "sw" } })
    expect(screen.getByText("Sw")).toHaveClass("autocomplete-match-text")
    fireEvent.click(screen.getByRole("option"))
    expect(changes).toEqual(["sw", "1"])
  })

  it("supports keyboard selection with the jQuery UI skin", () => {
    const changes: string[] = []
    render(
      <Harness
        id="choreographer"
        value=""
        onChange={(value) => changes.push(value)}
        options={["Alice", "Bob"]}
      />
    )

    const input = document.getElementById("choreographer") as HTMLInputElement
    fireEvent.focus(input)
    fireEvent.keyDown(input, { key: "ArrowDown" })
    fireEvent.keyDown(input, { key: "Enter" })
    expect(changes).toEqual(["Alice"])
  })

  it("opens the jQuery UI menu under the input and autofocuses the first option", () => {
    render(
      <Harness
        id="choreographer"
        value=""
        onChange={() => {}}
        options={["Alice", "Bob"]}
      />
    )

    const input = document.getElementById("choreographer") as HTMLInputElement
    const menu = document.getElementById("choreographer-menu") as HTMLElement
    jest.spyOn(input, "getBoundingClientRect").mockReturnValue({
      top: 100,
      bottom: 134,
      left: 24,
      width: 300,
    } as unknown as DOMRect)

    fireEvent.focus(input)
    expect(menu.style.display).toBe("none")

    fireEvent.keyDown(input, { key: "ArrowDown" })
    expect(menu.style.display).toBe("block")
    expect(menu.parentElement).toBe(document.body)
    expect(menu).toHaveStyle({
      position: "fixed",
      top: "134px",
      left: "24px",
      width: "max-content",
      minWidth: "300px",
      zIndex: "2000",
    })
    expect(screen.getAllByRole("option")[0]).toHaveAttribute(
      "aria-selected",
      "true"
    )

    jest.restoreAllMocks()
  })

  it("moves the jQuery UI highlight and clears it at either end", () => {
    render(
      <Harness
        id="choreographer"
        value=""
        onChange={() => {}}
        options={["Alice", "Bob"]}
      />
    )

    const input = document.getElementById("choreographer") as HTMLInputElement
    const active = () =>
      document.querySelector(".ui-menu-item-wrapper.ui-state-active")
        ?.textContent ?? null

    fireEvent.focus(input)
    fireEvent.keyDown(input, { key: "ArrowDown" })
    expect(active()).toBe("Alice")
    fireEvent.keyDown(input, { key: "ArrowDown" })
    expect(active()).toBe("Bob")
    fireEvent.keyDown(input, { key: "ArrowDown" })
    expect(active()).toBeNull()
    fireEvent.keyDown(input, { key: "ArrowDown" })
    expect(active()).toBe("Alice")
    fireEvent.keyDown(input, { key: "ArrowUp" })
    expect(active()).toBeNull()
    fireEvent.keyDown(input, { key: "ArrowUp" })
    expect(active()).toBe("Bob")
  })

  it("selects the highlighted option when tabbing away", () => {
    const changes: string[] = []
    render(
      <Harness
        id="choreographer"
        value=""
        onChange={(value) => changes.push(value)}
        options={["Alice", "Bob"]}
      />
    )

    const input = document.getElementById("choreographer") as HTMLInputElement
    fireEvent.focus(input)
    fireEvent.keyDown(input, { key: "ArrowDown" })
    fireEvent.keyDown(input, { key: "Tab" })
    expect(changes).toEqual(["Alice"])
    expect(
      (document.getElementById("choreographer-menu") as HTMLElement).style
        .display
    ).toBe("none")
  })

  it("filters on the raw term, matching jQuery UI", () => {
    render(
      <Harness
        id="choreographer"
        value=""
        onChange={() => {}}
        options={["Alice", "Bob Smith"]}
      />
    )

    const input = document.getElementById("choreographer") as HTMLInputElement
    fireEvent.change(input, { target: { value: " " } })
    expect(
      screen.getAllByRole("option").map((option) => option.textContent)
    ).toEqual(["Bob Smith"])
  })
})
