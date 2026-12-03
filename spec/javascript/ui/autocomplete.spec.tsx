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
})
