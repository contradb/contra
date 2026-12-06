import { installTagConstellations } from "../../../app/javascript/entrypoints/dance_show"

function constellation(checked = false) {
  return `
    <div class="tag-constellation" data-tag-id="1">
      <table><tr>
        <td><span class="glyphicon glyphicon-ok" data-contra-glyphicon-class="glyphicon-ok"></span></td>
        <td>
          <span class="tag-label ${checked ? "" : "tag-label-untagged"}">verified</span>
          <span class="tag-multiplier badge" data-other-user-count="2">2</span>
          <div class="tag-toggle-container">
            <input type="checkbox" class="tag-checkbox"
                   data-url="/duts"
                   data-params="dance_id=1&amp;tag_id=1"
                   ${checked ? "checked" : ""}>
          </div>
          <span class="off-sentence">off</span>
          <span class="on-sentence hidden">on</span>
        </td>
      </tr></table>
    </div>`
}

const fetchMock = jest.fn()

describe("dance show tag constellation", () => {
  beforeEach(() => {
    ;(globalThis as { fetch: unknown }).fetch = fetchMock
    fetchMock.mockReset()
    document.head.innerHTML = `<meta name="csrf-token" content="token">`
    document.body.innerHTML = constellation()
    installTagConstellations()
  })

  it("optimistically tags and uses the server response", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      text: async () => JSON.stringify({ on: true }),
    })
    const checkbox = document.querySelector(".tag-checkbox") as HTMLInputElement
    checkbox.click()
    await Promise.resolve()
    await Promise.resolve()

    expect(fetchMock).toHaveBeenCalledWith(
      "/duts",
      expect.objectContaining({ method: "POST" })
    )
    expect(checkbox.checked).toBe(true)
    expect(document.querySelector(".tag-multiplier")?.textContent).toBe("3")
    expect(
      document
        .querySelector(".tag-label")
        ?.classList.contains("tag-label-untagged")
    ).toBe(false)
    expect(
      document.querySelector(".on-sentence")?.classList.contains("hidden")
    ).toBe(false)
    expect(
      document.querySelector(".off-sentence")?.classList.contains("hidden")
    ).toBe(true)
  })

  it("reverts when the request fails", async () => {
    fetchMock.mockRejectedValue(new Error("offline"))
    const checkbox = document.querySelector(".tag-checkbox") as HTMLInputElement
    checkbox.click()
    await Promise.resolve()
    await Promise.resolve()

    expect(checkbox.checked).toBe(false)
    expect(document.querySelector(".tag-multiplier")?.textContent).toBe("2")
    expect(
      document.querySelector(".on-sentence")?.classList.contains("hidden")
    ).toBe(true)
    expect(
      document.querySelector(".off-sentence")?.classList.contains("hidden")
    ).toBe(false)
  })
})
