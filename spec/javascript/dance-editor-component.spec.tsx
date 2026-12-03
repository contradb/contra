import * as React from "react"
import { fireEvent, render } from "@testing-library/react"

import { DanceEditor } from "../../app/javascript/dance-editor/dance-editor"
import { FORMATION_CHOICES } from "../../app/javascript/dance-editor/model"

const data = {
  figures: [{ move: "swing", parameter_values: ["neighbors", "balance", 16] }],
  title: "Test Dance",
  choreographer_name: "",
  start_type: "improper",
  preamble: "",
  notes: "",
  hook: "",
  publish: "all" as const,
}

function renderEditor(figures = data.figures) {
  return render(
    <DanceEditor
      data={{ ...data, figures }}
      dialect={{ moves: {}, dancers: {} }}
      choreographerNames={["Becky Hill"]}
      formationChoices={FORMATION_CHOICES}
    />
  )
}

describe("DanceEditor form integration", () => {
  test("the hidden figures_json input tracks parameter edits", () => {
    renderEditor()
    fireEvent.click(document.getElementById("figure-0") as Element)

    const sets = document.querySelectorAll(
      ".figure-value-setter-div select"
    ) as NodeListOf<HTMLSelectElement>
    fireEvent.change(sets[2], { target: { value: "8" } })

    const hidden = document.getElementById(
      "dance-figures-json"
    ) as HTMLInputElement
    expect(hidden.name).toBe("dance[figures_json]")
    expect(JSON.parse(hidden.value)).toEqual([
      { parameter_values: ["neighbors", "balance", 8], move: "swing" },
    ])
  })

  test("Remove is disabled exactly when nothing is selected", () => {
    renderEditor([])
    const remove = document.querySelector(".delete-figure") as HTMLButtonElement
    expect(remove.getAttribute("disabled")).toBe("disabled")

    fireEvent.click(document.getElementById("figure-0") as Element)
    expect(remove.getAttribute("disabled")).toBeNull()

    fireEvent.click(document.getElementById("figure-0") as Element)
    expect(remove.getAttribute("disabled")).toBe("disabled")
  })
})
