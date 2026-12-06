// Behaviour-only replacements for the Bootstrap 3 plugins the app used.
//
// The frozen stylesheet still expects Bootstrap 3's classes (in, open, active,
// collapsing, tooltip, modal-open, ...), so these routines recreate those class
// changes and ARIA updates without jQuery or Bootstrap's JavaScript.

function closest(element: Element | null, selector: string): Element | null {
  return element?.closest(selector) ?? null
}

function collapseTarget(button: Element): Element | null {
  const selector =
    button.getAttribute("data-target") ?? button.getAttribute("href")
  if (!selector || selector === "#") return null
  try {
    return document.querySelector(selector)
  } catch {
    return null
  }
}

function toggleCollapse(button: Element) {
  const target = collapseTarget(button)
  if (!target) return
  const open = target.classList.contains("in")
  target.classList.toggle("in", !open)
  button.classList.toggle("collapsed", open)
  button.setAttribute("aria-expanded", String(!open))
}

function closeDropdowns(except?: Element) {
  document
    .querySelectorAll<HTMLElement>(".dropdown.open, .btn-group.open")
    .forEach((dropdown) => {
      if (except && dropdown === except) return
      dropdown.classList.remove("open")
      dropdown
        .querySelectorAll<HTMLElement>("[data-toggle='dropdown']")
        .forEach((toggle) => toggle.setAttribute("aria-expanded", "false"))
    })
}

function toggleDropdown(toggle: Element) {
  // Bootstrap 3 takes the toggle's parent, whether it is .dropdown or a
  // .btn-group (the search-ex editor uses the latter).
  const dropdown = closest(toggle, ".dropdown") ?? toggle.parentElement
  if (!dropdown) return
  const open = dropdown.classList.contains("open")
  closeDropdowns()
  if (open) return
  dropdown.classList.add("open")
  toggle.setAttribute("aria-expanded", "true")
}

function findTabContent(link: Element): ParentNode {
  return (
    closest(link, ".container")?.querySelector(".tab-content") ??
    closest(link, ".tab-content") ??
    document
  )
}

function activateTab(link: Element) {
  const href = link.getAttribute("href")
  if (!href?.startsWith("#")) return
  const target = document.querySelector(href)
  if (!target) return

  const nav = closest(link, ".nav")
  nav?.querySelectorAll(".active").forEach((item) => {
    item.classList.remove("active")
  })
  closest(link, "li")?.classList.add("active")

  const content = findTabContent(link)
  content.querySelectorAll(".tab-pane").forEach((pane) => {
    pane.classList.remove("active", "in")
  })
  target.classList.add("active", "in")
}

let tooltipEl: HTMLDivElement | null = null

function hideTooltip() {
  tooltipEl?.remove()
  tooltipEl = null
}

function showTooltip(trigger: Element) {
  hideTooltip()
  const text = trigger.getAttribute("title")
  if (!text) return
  trigger.setAttribute("data-original-title", text)
  trigger.removeAttribute("title")

  const placement = trigger.getAttribute("data-placement") ?? "top"
  const tooltip = document.createElement("div")
  tooltip.className = `tooltip ${placement}`
  tooltip.setAttribute("role", "tooltip")
  const arrow = document.createElement("div")
  arrow.className = "tooltip-arrow"
  const inner = document.createElement("div")
  inner.className = "tooltip-inner"
  inner.textContent = text
  tooltip.append(arrow, inner)
  document.body.appendChild(tooltip)
  tooltipEl = tooltip

  const rect = trigger.getBoundingClientRect()
  const tipRect = tooltip.getBoundingClientRect()
  const gap = 3
  let top = rect.top + window.scrollY
  let left = rect.left + window.scrollX

  if (placement === "left") {
    top = rect.top + window.scrollY + rect.height / 2 - tipRect.height / 2
    left = rect.left + window.scrollX - tipRect.width - gap
  } else if (placement === "right") {
    top = rect.top + window.scrollY + rect.height / 2 - tipRect.height / 2
    left = rect.left + window.scrollX + rect.width + gap
  } else if (placement === "bottom") {
    top = rect.top + window.scrollY + rect.height + gap
    left = rect.left + window.scrollX + rect.width / 2 - tipRect.width / 2
  } else {
    top = rect.top + window.scrollY - tipRect.height - gap
    left = rect.left + window.scrollX + rect.width / 2 - tipRect.width / 2
  }

  tooltip.style.top = `${Math.max(0, top)}px`
  tooltip.style.left = `${Math.max(0, left)}px`
  tooltip.classList.add("in")
}

let backdrop: HTMLDivElement | null = null
let modalReturnFocus: HTMLElement | null = null

function focusFirst(modal: Element) {
  const focusable = modal.querySelector<HTMLElement>(
    "input:not([type=hidden]), select, textarea, button, [href], [tabindex]:not([tabindex='-1'])"
  )
  focusable?.focus()
}

function openModal(modal: Element) {
  if (!(modal instanceof HTMLElement)) return
  modalReturnFocus = document.activeElement as HTMLElement | null
  if (!backdrop) {
    backdrop = document.createElement("div")
    backdrop.className = "modal-backdrop fade"
    document.body.appendChild(backdrop)
  }
  document.body.classList.add("modal-open")
  modal.style.display = "block"
  modal.removeAttribute("aria-hidden")
  requestAnimationFrame(() => {
    modal.classList.add("in")
    backdrop?.classList.add("in")
    focusFirst(modal)
  })
}

function closeModal(modal: Element) {
  if (!(modal instanceof HTMLElement)) return
  modal.classList.remove("in")
  backdrop?.classList.remove("in")
  const finish = () => {
    modal.style.display = "none"
    modal.setAttribute("aria-hidden", "true")
    backdrop?.remove()
    backdrop = null
    document.body.classList.remove("modal-open")
    modalReturnFocus?.focus()
    modalReturnFocus = null
  }
  const duration = 300
  window.setTimeout(finish, duration)
}

function openModals(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(".modal.in"))
}

export function installBootstrapCompat() {
  document.addEventListener("click", (event) => {
    const target = event.target as Element | null
    if (!target) return

    const dismiss = closest(target, "[data-dismiss='modal']")
    if (dismiss) {
      event.preventDefault()
      const modal = closest(dismiss, ".modal")
      if (modal) closeModal(modal)
      return
    }

    if (target === backdrop) {
      event.preventDefault()
      const modal = openModals().at(-1)
      if (modal) closeModal(modal)
      return
    }

    const collapse = closest(target, "[data-toggle='collapse']")
    if (collapse) {
      event.preventDefault()
      toggleCollapse(collapse)
      return
    }

    const dropdown = closest(target, "[data-toggle='dropdown']")
    if (dropdown) {
      event.preventDefault()
      toggleDropdown(dropdown)
      return
    }

    const tab = closest(target, "[data-toggle='tab']")
    if (tab) {
      event.preventDefault()
      activateTab(tab)
      return
    }

    const modal = closest(target, "[data-toggle='modal']")
    if (modal) {
      event.preventDefault()
      const selector = modal.getAttribute("data-target")
      if (selector) {
        const dialog = document.querySelector(selector)
        if (dialog) openModal(dialog)
      }
      return
    }

    // Bootstrap 3 closes an open menu when one of its items is clicked.
    if (closest(target, ".dropdown-menu")) {
      closeDropdowns()
      return
    }
    if (
      !closest(target, ".dropdown") &&
      !closest(target, ".btn-group.open")
    ) {
      closeDropdowns()
    }
  })

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return
    const modal = openModals().at(-1)
    if (modal) {
      event.preventDefault()
      closeModal(modal)
      return
    }
    closeDropdowns()
    hideTooltip()
  })

  document.addEventListener("mouseover", (event) => {
    const trigger = closest(event.target as Element, "[data-toggle='tooltip']")
    if (!trigger) return
    if (
      closest(
        event.relatedTarget as Element | null,
        "[data-toggle='tooltip']"
      ) === trigger
    ) {
      return
    }
    showTooltip(trigger)
  })

  document.addEventListener("mouseout", (event) => {
    const trigger = closest(event.target as Element, "[data-toggle='tooltip']")
    if (!trigger) return
    if (trigger.contains(event.relatedTarget as Node | null)) return
    trigger.setAttribute(
      "title",
      trigger.getAttribute("data-original-title") ?? ""
    )
    trigger.removeAttribute("data-original-title")
    hideTooltip()
  })

  document.addEventListener("focusin", (event) => {
    const trigger = closest(event.target as Element, "[data-toggle='tooltip']")
    if (trigger) showTooltip(trigger)
  })

  document.addEventListener("focusout", (event) => {
    const trigger = closest(event.target as Element, "[data-toggle='tooltip']")
    if (!trigger) return
    trigger.setAttribute(
      "title",
      trigger.getAttribute("data-original-title") ?? ""
    )
    trigger.removeAttribute("data-original-title")
    hideTooltip()
  })
}
