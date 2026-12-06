// Replaces the jQuery tag-constellation and validation-toggle code on the
// dance show page. The server-rendered markup is intentionally untouched.

import { csrfToken } from "../ui/csrf"

let syncingCheckbox: HTMLInputElement | null = null

function syncCheckbox(checkbox: HTMLInputElement, checked: boolean) {
  syncingCheckbox = checkbox
  checkbox.checked = checked
  checkbox.dispatchEvent(new Event("change"))
  syncingCheckbox = null
}

function setVisual(constellation: Element, checked: boolean, count: number) {
  const multiplier = constellation.querySelector<HTMLElement>(".tag-multiplier")
  const label = constellation.querySelector<HTMLElement>(".tag-label")
  const glyphicon = constellation.querySelector<HTMLElement>(".glyphicon")
  const onSentence = constellation.querySelector<HTMLElement>(".on-sentence")
  const offSentence = constellation.querySelector<HTMLElement>(".off-sentence")

  if (multiplier) multiplier.textContent = count === 0 ? "" : String(count)
  label?.classList.toggle("tag-label-untagged", count === 0)
  if (onSentence) onSentence.style.display = checked ? "" : "none"
  if (offSentence) offSentence.style.display = checked ? "none" : ""

  if (glyphicon) {
    const realClass = glyphicon.dataset.contraGlyphiconClass ?? ""
    glyphicon.classList.remove("glyphicon-time")
    glyphicon.classList.toggle("invisible", count === 0)
    if (realClass) glyphicon.classList.add(realClass)
  }
}

async function submitTag(checkbox: HTMLInputElement) {
  const constellation = checkbox.closest(".tag-constellation")
  if (!constellation) return
  const multiplier = constellation.querySelector<HTMLElement>(".tag-multiplier")
  const otherCount = Number(multiplier?.dataset.otherUserCount ?? 0)
  const checked = checkbox.checked
  const glyphicon = constellation.querySelector<HTMLElement>(".glyphicon")
  const realClass = glyphicon?.dataset.contraGlyphiconClass ?? ""

  setVisual(constellation, checked, otherCount + (checked ? 1 : 0))
  glyphicon?.classList.remove("invisible")
  if (realClass) glyphicon?.classList.remove(realClass)
  glyphicon?.classList.add("glyphicon-time")

  const params = new URLSearchParams(checkbox.dataset.params ?? "")
  if (checked) params.set("checked", "yeah")

  try {
    const response = await fetch(checkbox.dataset.url ?? "/duts", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
        "X-CSRF-Token": csrfToken(),
      },
      body: params.toString(),
    })
    if (!response.ok) throw new Error(`tag toggle failed: ${response.status}`)
    let on = checked
    const text = await response.text()
    if (text) {
      try {
        on = Boolean(JSON.parse(text).on)
      } catch {
        on = checked
      }
    }
    syncCheckbox(checkbox, on)
    setVisual(constellation, on, otherCount + (on ? 1 : 0))
  } catch (error) {
    console.error(error)
    syncCheckbox(checkbox, !checked)
    setVisual(constellation, !checked, otherCount + (!checked ? 1 : 0))
    glyphicon?.classList.remove("glyphicon-time")
    if (realClass) glyphicon?.classList.add(realClass)
  }
}

export function installTagConstellations() {
  document
    .querySelectorAll<HTMLElement>(".tag-constellation")
    .forEach((constellation) => {
      const checkbox =
        constellation.querySelector<HTMLInputElement>(".tag-checkbox")
      if (!checkbox) return

      const loginRedirect = constellation.querySelector(
        ".tag-redirect-click-to-login"
      )
      if (loginRedirect) {
        loginRedirect.addEventListener(
          "click",
          (event) => {
            event.preventDefault()
            event.stopPropagation()
            window.location.href = "/tag-without-login"
          },
          true
        )
      }

      checkbox.addEventListener("change", () => {
        if (checkbox === syncingCheckbox) return
        void submitTag(checkbox)
      })
    })
}

function start() {
  installTagConstellations()
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start)
} else {
  start()
}
