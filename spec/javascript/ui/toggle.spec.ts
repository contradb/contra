import { enhanceToggles } from "../../../app/javascript/ui/toggle"

describe("bootstrap-toggle compatibility", () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div class="validation-toggle-partial">
        <input type="checkbox" class="validation-toggle"
               data-toggle="toggle" data-on="Validate" data-size="small">
      </div>`
    enhanceToggles(document)
  })

  it("wraps the checkbox in the same DOM bootstrap-toggle produced", () => {
    const wrapper = document.querySelector(".toggle") as HTMLElement
    const input = document.querySelector(
      ".validation-toggle"
    ) as HTMLInputElement
    expect(wrapper).toBeTruthy()
    expect(wrapper.dataset.toggle).toBe("toggle")
    expect(wrapper.querySelector("input")).toBe(input)
    expect(wrapper.querySelector(".toggle-group")).toBeTruthy()
    expect(wrapper.querySelector(".toggle-on")?.textContent).toBe("Validate")
    expect(wrapper.querySelector(".toggle-off")?.textContent).toBe("Off")
    expect(wrapper.querySelector(".toggle-handle")).toBeTruthy()
    expect(wrapper.classList.contains("off")).toBe(true)
    expect(wrapper.classList.contains("btn-sm")).toBe(true)
  })

  it("toggles on click and keeps the input in sync", () => {
    const wrapper = document.querySelector(".toggle") as HTMLElement
    const input = document.querySelector(
      ".validation-toggle"
    ) as HTMLInputElement
    const changes: boolean[] = []
    input.addEventListener("change", () => changes.push(input.checked))

    wrapper.click()
    expect(input.checked).toBe(true)
    expect(changes).toEqual([true])
    expect(wrapper.classList.contains("off")).toBe(false)

    wrapper.click()
    expect(input.checked).toBe(false)
    expect(changes).toEqual([true, false])
    expect(wrapper.classList.contains("off")).toBe(true)
  })

  it("is idempotent", () => {
    enhanceToggles(document)
    expect(document.querySelectorAll(".toggle")).toHaveLength(1)
  })

  it("sets the initial state before inserting the wrapper", () => {
    document.body.innerHTML = `
      <div>
        <input type="checkbox" data-toggle="toggle" data-on="Validate">
      </div>`

    const insertBefore = jest.spyOn(Node.prototype, "insertBefore")
    try {
      enhanceToggles(document)

      const insertion = insertBefore.mock.calls.find(
        ([node]) => node instanceof Element && node.classList.contains("toggle")
      )
      expect(insertion).toBeTruthy()
      const wrapper = insertion?.[0] as HTMLElement
      expect(wrapper.classList.contains("off")).toBe(true)
      expect(wrapper.classList.contains("btn-default")).toBe(true)
    } finally {
      insertBefore.mockRestore()
    }
  })
})
