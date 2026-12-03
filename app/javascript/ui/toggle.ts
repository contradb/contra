// A small, dependency-free replacement for bootstrap-toggle 2.2.
//
// It intentionally produces the same DOM the plugin produced, because the
// frozen stylesheet targets .toggle/.toggle-group/.toggle-on/.toggle-off.
// Server-rendered checkboxes keep their data-* attributes; this module wraps
// them on load, exactly like the old plugin did.

const SIZE_CLASSES: Record<string, string> = {
  large: "btn-lg",
  small: "btn-sm",
  mini: "btn-xs",
}

const FALLBACK_SIZE: Record<string, [number, number]> = {
  large: [79, 45],
  small: [50, 30],
  mini: [35, 22],
  normal: [59, 34],
}

function sizeClass(size: string): string {
  return SIZE_CLASSES[size] ?? ""
}

function enhanceToggle(input: HTMLInputElement) {
  if (input.dataset.toggleEnhanced === "true") return
  input.dataset.toggleEnhanced = "true"

  const size = input.dataset.size ?? "normal"
  const onText = input.dataset.on ?? "On"
  const offText = input.dataset.off ?? "Off"
  const onStyle = input.dataset.onstyle ?? "primary"
  const offStyle = input.dataset.offstyle ?? "default"
  const extraStyle = input.dataset.style ?? ""
  const onClass = `btn-${onStyle}`
  const offClass = `btn-${offStyle}`
  const btnSize = sizeClass(size)

  const parent = input.parentNode
  const wrapper = document.createElement("div")
  wrapper.className = "toggle btn"
  wrapper.dataset.toggle = "toggle"

  const group = document.createElement("div")
  group.className = "toggle-group"

  const onLabel = document.createElement("label")
  onLabel.className = `btn ${onClass} ${btnSize}`.trim()
  onLabel.textContent = onText

  const offLabel = document.createElement("label")
  offLabel.className = `btn ${offClass} ${btnSize} active`.trim()
  offLabel.textContent = offText

  const handle = document.createElement("span")
  handle.className = `toggle-handle btn btn-default ${btnSize}`.trim()

  group.append(onLabel, offLabel, handle)
  wrapper.appendChild(group)

  const sync = () => {
    wrapper.classList.remove(onClass, offClass, "off")
    wrapper.classList.add(input.checked ? onClass : offClass)
    if (!input.checked) wrapper.classList.add("off")
  }

  // Apply the state before insertion. Otherwise the browser computes an "on"
  // position for the new .toggle-group and then transitions it to "off".
  sync()
  parent?.insertBefore(wrapper, input)
  wrapper.appendChild(input)

  const measure = () => {
    const fallback = FALLBACK_SIZE[size] ?? FALLBACK_SIZE.normal
    const width =
      input.dataset.width ??
      `${
        Math.max(fallback[0], onLabel.offsetWidth, offLabel.offsetWidth) +
        handle.offsetWidth / 2
      }px`
    const height =
      input.dataset.height ??
      `${Math.max(fallback[1], onLabel.offsetHeight, offLabel.offsetHeight)}px`
    wrapper.style.width = width
    wrapper.style.height = height
  }

  // The plugin measured the labels before making them absolutely positioned.
  measure()
  onLabel.classList.add("toggle-on")
  offLabel.classList.add("toggle-off")
  ;[btnSize, extraStyle].filter(Boolean).forEach((name) => {
    wrapper.classList.add(name)
  })

  wrapper.addEventListener("click", (event) => {
    if (input.disabled) return
    event.preventDefault()
    input.checked = !input.checked
    input.dispatchEvent(new Event("change", { bubbles: true }))
  })

  input.addEventListener("change", sync)
  window.addEventListener("resize", measure)
}

export function enhanceToggles(root: ParentNode = document) {
  root
    .querySelectorAll<HTMLInputElement>(
      'input[type="checkbox"][data-toggle~="toggle"]'
    )
    .forEach(enhanceToggle)
}
