import * as React from "react"
import { render, fireEvent } from "@testing-library/react"

import FiltersTab from "../../app/javascript/filters-tab"

const makeDictionary = () => ({
  title: "",
  choreographer: "",
  user: "",
  hook: "",
  verifiedChecked: true,
  notVerifiedChecked: false,
  verifiedCheckedByMe: false,
  notVerifiedCheckedByMe: false,
  publishAll: true,
  publishSketchbook: false,
  publishOff: false,
  enteredByMe: false,
  improper: true,
  becket: true,
  proper: true,
  otherFormation: true,
  setTitle: jest.fn(),
  setChoreographer: jest.fn(),
  setUser: jest.fn(),
  setHook: jest.fn(),
  setVerifiedChecked: jest.fn(),
  setNotVerifiedChecked: jest.fn(),
  setVerifiedCheckedByMe: jest.fn(),
  setNotVerifiedCheckedByMe: jest.fn(),
  setPublishAll: jest.fn(),
  setPublishSketchbook: jest.fn(),
  setPublishOff: jest.fn(),
  setEnteredByMe: jest.fn(),
  setImproper: jest.fn(),
  setBecket: jest.fn(),
  setProper: jest.fn(),
  setOtherFormation: jest.fn(),
})

const clearCookie = () => {
  document.cookie = "signed_in=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/"
}

describe("FiltersTab", () => {
  afterEach(clearCookie)

  it("renders the text filters with their current values", () => {
    const dictionary = makeDictionary()
    dictionary.title = "Baby"

    const { container } = render(
      <FiltersTab dictionary={dictionary} isClear={false} clear={jest.fn()} />
    )

    const title = container.querySelector(".ez-title-filter") as HTMLInputElement
    expect(title.value).toBe("Baby")
    expect(container.querySelector(".ez-choreographer-filter")).toBeTruthy()
    expect(container.querySelector(".ez-user-filter")).toBeTruthy()
    expect(container.querySelector(".ez-hook-filter")).toBeTruthy()
  })

  it("sends text edits to the matching setter", () => {
    const dictionary = makeDictionary()
    const { container } = render(
      <FiltersTab dictionary={dictionary} isClear={false} clear={jest.fn()} />
    )

    fireEvent.change(container.querySelector(".ez-title-filter") as Element, {
      target: { value: "Baby" },
    })

    expect(dictionary.setTitle).toHaveBeenCalledWith("Baby")
  })

  it("sends checkbox changes to the matching setter", () => {
    const dictionary = makeDictionary()
    const { container } = render(
      <FiltersTab dictionary={dictionary} isClear={false} clear={jest.fn()} />
    )

    fireEvent.click(container.querySelector("#ez-verified") as Element)

    expect(dictionary.setVerifiedChecked).toHaveBeenCalledWith(false)
  })

  it("disables signed-in-only filters when signed out", () => {
    const { container } = render(
      <FiltersTab
        dictionary={makeDictionary()}
        isClear={false}
        clear={jest.fn()}
      />
    )

    const verifiedByMe = container.querySelector(
      "#ez-verified-by-me"
    ) as HTMLInputElement
    expect(verifiedByMe.disabled).toBe(true)
    expect(verifiedByMe.closest("label")?.title).toBe("must be logged in")
    expect(container.querySelector("#ez-entered-by-me")).toBeDisabled()
    expect(container.querySelector("#ez-private")).toBeNull()
  })

  it("shows the private filter to admins", () => {
    document.cookie = "signed_in=admin; path=/"
    const dictionary = makeDictionary()

    const { container } = render(
      <FiltersTab dictionary={dictionary} isClear={false} clear={jest.fn()} />
    )

    const privateFilter = container.querySelector("#ez-private") as Element
    expect(privateFilter).toBeTruthy()

    fireEvent.click(privateFilter)

    expect(dictionary.setPublishOff).toHaveBeenCalledWith(true)
  })

  it("hides the clear button when the filter is already clear", () => {
    const clear = jest.fn()
    const { container, rerender } = render(
      <FiltersTab dictionary={makeDictionary()} isClear={true} clear={clear} />
    )

    const button = container.querySelector(".clear-button") as HTMLButtonElement
    expect(button.style.visibility).toBe("hidden")

    fireEvent.click(button)
    expect(clear).toHaveBeenCalled()

    rerender(
      <FiltersTab dictionary={makeDictionary()} isClear={false} clear={clear} />
    )
    expect(
      (container.querySelector(".clear-button") as HTMLButtonElement).style
        .visibility
    ).toBe("")
  })
})
