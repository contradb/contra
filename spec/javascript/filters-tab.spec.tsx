import React from "react"
import { render } from "@testing-library/react"
import Cookie from "js-cookie"
import FiltersTab from "filters-tab"

const dictionary = (): any => ({
  title: "",
  setTitle: jest.fn(),
  choreographer: "",
  setChoreographer: jest.fn(),
  user: "",
  setUser: jest.fn(),
  hook: "",
  setHook: jest.fn(),
  verifiedChecked: false,
  setVerifiedChecked: jest.fn(),
  notVerifiedChecked: false,
  setNotVerifiedChecked: jest.fn(),
  verifiedCheckedByMe: false,
  setVerifiedCheckedByMe: jest.fn(),
  notVerifiedCheckedByMe: false,
  setNotVerifiedCheckedByMe: jest.fn(),
  publishAll: false,
  setPublishAll: jest.fn(),
  publishSketchbook: false,
  setPublishSketchbook: jest.fn(),
  publishOff: false,
  setPublishOff: jest.fn(),
  enteredByMe: false,
  setEnteredByMe: jest.fn(),
  improper: false,
  setImproper: jest.fn(),
  becket: false,
  setBecket: jest.fn(),
  proper: false,
  setProper: jest.fn(),
  otherFormation: false,
  setOtherFormation: jest.fn(),
})

const renderTab = (isAdmin: boolean): ReturnType<typeof render> =>
  render(
    <FiltersTab
      dictionary={dictionary()}
      isClear={true}
      clear={jest.fn()}
      isAdmin={isAdmin}
    />
  )

describe("FiltersTab signed_in cookie", () => {
  afterEach(() => Cookie.remove("signed_in"))

  it("treats the presence of a signed value as signed in", () => {
    Cookie.set("signed_in", "true--signature")

    const { getByLabelText } = renderTab(false)

    expect(getByLabelText("verified by me")).not.toBeDisabled()
  })

  it("disables signed-in filters when the cookie is absent", () => {
    const { getByLabelText } = renderTab(false)

    expect(getByLabelText("verified by me")).toBeDisabled()
  })

  it("uses the server-rendered admin flag instead of the cookie value", () => {
    Cookie.set("signed_in", "true--signature")

    const { getByLabelText, queryByLabelText, rerender } = renderTab(false)
    expect(queryByLabelText(/private/)).toBeNull()

    rerender(
      <FiltersTab
        dictionary={dictionary()}
        isClear={true}
        clear={jest.fn()}
        isAdmin={true}
      />
    )
    expect(getByLabelText(/private/)).toBeInTheDocument()
  })
})
