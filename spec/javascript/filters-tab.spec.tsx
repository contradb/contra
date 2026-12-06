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

const renderTab = (isAdmin: boolean, dictionary = makeDictionary()) =>
  render(
    <FiltersTab
      dictionary={dictionary}
      isClear={false}
      clear={jest.fn()}
      isAdmin={isAdmin}
    />
  )

describe("FiltersTab", () => {
  afterEach(clearCookie)

  it("renders the text filters with their current values", () => {
    const dictionary = makeDictionary()
    dictionary.title = "Baby"

    const { container } = renderTab(false, dictionary)

    const title = container.querySelector(".ez-title-filter") as HTMLInputElement
    expect(title.value).toBe("Baby")
    expect(container.querySelector(".ez-choreographer-filter")).toBeTruthy()
    expect(container.querySelector(".ez-user-filter")).toBeTruthy()
    expect(container.querySelector(".ez-hook-filter")).toBeTruthy()
  })

  it("sends text edits to the matching setter", () => {
    const dictionary = makeDictionary()
    const { container } = renderTab(false, dictionary)

    fireEvent.change(container.querySelector(".ez-title-filter") as Element, {
      target: { value: "Baby" },
    })

    expect(dictionary.setTitle).toHaveBeenCalledWith("Baby")
  })

  it("sends checkbox changes to the matching setter", () => {
    const dictionary = makeDictionary()
    const { container } = renderTab(false, dictionary)

    fireEvent.click(container.querySelector("#ez-verified") as Element)

    expect(dictionary.setVerifiedChecked).toHaveBeenCalledWith(false)
  })

  it("disables signed-in-only filters when signed out", () => {
    const { container } = renderTab(false)

    const verifiedByMe = container.querySelector(
      "#ez-verified-by-me"
    ) as HTMLInputElement
    expect(verifiedByMe.disabled).toBe(true)
    expect(verifiedByMe.closest("label")?.title).toBe("must be logged in")
    expect(container.querySelector("#ez-entered-by-me")).toBeDisabled()
    expect(container.querySelector("#ez-private")).toBeNull()
  })

  it("enables signed-in filters from the presence of the signed cookie", () => {
    document.cookie = "signed_in=true--signature; path=/"
    const { container } = renderTab(false)

    expect(container.querySelector("#ez-verified-by-me")).not.toBeDisabled()
    expect(container.querySelector("#ez-entered-by-me")).not.toBeDisabled()
  })

  it("does not treat the signed_in cookie value as a role", () => {
    document.cookie = "signed_in=admin; path=/"
    const { container } = renderTab(false)

    expect(container.querySelector("#ez-private")).toBeNull()
  })

  it("shows the private filter when the server says the user is an admin", () => {
    document.cookie = "signed_in=true--signature; path=/"
    const dictionary = makeDictionary()

    const { container } = renderTab(true, dictionary)

    const privateFilter = container.querySelector("#ez-private") as Element
    expect(privateFilter).toBeTruthy()

    fireEvent.click(privateFilter)

    expect(dictionary.setPublishOff).toHaveBeenCalledWith(true)
  })

  it("hides the clear button when the filter is already clear", () => {
    const clear = jest.fn()
    const dictionary = makeDictionary()
    const { container, rerender } = render(
      <FiltersTab
        dictionary={dictionary}
        isClear={true}
        clear={clear}
        isAdmin={false}
      />
    )

    const button = container.querySelector(".clear-button") as HTMLButtonElement
    expect(button.style.visibility).toBe("hidden")

    fireEvent.click(button)
    expect(clear).toHaveBeenCalled()

    rerender(
      <FiltersTab
        dictionary={makeDictionary()}
        isClear={false}
        clear={clear}
        isAdmin={false}
      />
    )
    expect(
      (container.querySelector(".clear-button") as HTMLButtonElement).style
        .visibility
    ).toBe("")
  })
})
