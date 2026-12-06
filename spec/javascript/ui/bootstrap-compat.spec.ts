import { installBootstrapCompat } from "../../../app/javascript/ui/bootstrap-compat"

describe("Bootstrap 3 behaviour compatibility", () => {
  beforeAll(() => installBootstrapCompat())

  beforeEach(() => {
    document.body.innerHTML = ""
    document.body.className = ""
  })

  it("collapses and expands a navbar", () => {
    document.body.innerHTML = `
      <button id="toggle" data-toggle="collapse" data-target="#navbar"></button>
      <div id="navbar" class="navbar-collapse collapse"></div>`
    const button = document.getElementById("toggle") as HTMLElement
    const navbar = document.getElementById("navbar") as HTMLElement

    button.click()
    expect(navbar.classList.contains("in")).toBe(true)
    expect(button.getAttribute("aria-expanded")).toBe("true")

    button.click()
    expect(navbar.classList.contains("in")).toBe(false)
    expect(button.getAttribute("aria-expanded")).toBe("false")
  })

  it("opens a dropdown and closes it on an outside click", () => {
    document.body.innerHTML = `
      <div class="dropdown" id="dropdown">
        <a id="toggle" data-toggle="dropdown"></a>
        <ul class="dropdown-menu"></ul>
      </div>
      <p id="outside"></p>`
    const dropdown = document.getElementById("dropdown") as HTMLElement
    const toggle = document.getElementById("toggle") as HTMLElement

    toggle.click()
    expect(dropdown.classList.contains("open")).toBe(true)
    expect(toggle.getAttribute("aria-expanded")).toBe("true")

    document.getElementById("outside")!.click()
    expect(dropdown.classList.contains("open")).toBe(false)
  })

  it("switches tabs", () => {
    document.body.innerHTML = `
      <div class="container">
        <ul class="nav nav-tabs">
          <li class="active"><a id="one" data-toggle="tab" href="#pane-one">One</a></li>
          <li><a id="two" data-toggle="tab" href="#pane-two">Two</a></li>
        </ul>
        <div class="tab-content">
          <div id="pane-one" class="tab-pane fade in active"></div>
          <div id="pane-two" class="tab-pane fade"></div>
        </div>
      </div>`
    document.getElementById("two")!.click()
    expect(
      document.getElementById("pane-one")!.classList.contains("active")
    ).toBe(false)
    expect(
      document.getElementById("pane-two")!.classList.contains("active")
    ).toBe(true)
    expect(document.getElementById("pane-two")!.classList.contains("in")).toBe(
      true
    )
  })

  it("opens and closes a modal", () => {
    jest.useFakeTimers()
    document.body.innerHTML = `
      <button id="open" data-toggle="modal" data-target="#modal">open</button>
      <div id="modal" class="modal fade" aria-hidden="true">
        <div class="modal-dialog"><div class="modal-content">
          <button id="close" data-dismiss="modal">close</button>
          <input id="first">
        </div></div>
      </div>`
    document.getElementById("open")!.click()
    expect(document.body.classList.contains("modal-open")).toBe(true)
    expect(document.getElementById("modal")!.style.display).toBe("block")
    expect(document.querySelector(".modal-backdrop")).toBeTruthy()

    document.getElementById("close")!.click()
    jest.runAllTimers()
    expect(document.body.classList.contains("modal-open")).toBe(false)
    expect(document.querySelector(".modal-backdrop")).toBeNull()
    jest.useRealTimers()
  })
})
