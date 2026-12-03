import { csrfToken } from "./csrf"

function confirmIfNeeded(element: Element): boolean {
  const message = element.getAttribute("data-confirm")
  return !message || window.confirm(message)
}

function submitMethodLink(link: HTMLAnchorElement) {
  if (!confirmIfNeeded(link)) return
  const method = (link.getAttribute("data-method") ?? "post").toLowerCase()
  const form = document.createElement("form")
  form.method = "post"
  form.action = link.href
  form.style.display = "none"

  const csrf = document.createElement("input")
  csrf.type = "hidden"
  csrf.name = "authenticity_token"
  csrf.value = csrfToken()
  form.appendChild(csrf)

  if (method !== "post") {
    const override = document.createElement("input")
    override.type = "hidden"
    override.name = "_method"
    override.value = method
    form.appendChild(override)
  }

  document.body.appendChild(form)
  form.submit()
}

function disableSubmitButtons(form: HTMLFormElement) {
  form
    .querySelectorAll<HTMLInputElement | HTMLButtonElement>(
      "input[type=submit][data-disable-with], button[type=submit][data-disable-with]"
    )
    .forEach((button) => {
      const value = button.getAttribute("data-disable-with")
      if (!value) return
      if (button instanceof HTMLInputElement) {
        button.value = value
      } else {
        button.textContent = value
      }
      button.disabled = true
    })
}

export function installRailsUjs() {
  document.addEventListener("click", (event) => {
    const target = event.target as Element | null
    const link = target?.closest<HTMLAnchorElement>("a[data-method]")
    if (!link) return
    event.preventDefault()
    submitMethodLink(link)
  })

  document.addEventListener("submit", (event) => {
    const form = event.target as HTMLFormElement | null
    if (!form) return
    if (!confirmIfNeeded(form)) {
      event.preventDefault()
      return
    }
    disableSubmitButtons(form)
  })
}
