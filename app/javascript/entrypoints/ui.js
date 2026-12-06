// Shared behaviour for every page. Replaces jQuery + Bootstrap 3 + jquery-ujs +
// bootstrap-toggle in the frozen-UI rewrite.

import { installBootstrapCompat } from "../ui/bootstrap-compat"
import { installRailsUjs } from "../ui/rails-ujs"
import { enhanceToggles } from "../ui/toggle"

function syncValidationToggle(checkbox) {
  if (checkbox.checked) {
    document.body.classList.remove("no-lingo-lines")
  } else {
    document.body.classList.add("no-lingo-lines")
  }
}

function installValidationToggles() {
  document.querySelectorAll(".validation-toggle").forEach((checkbox) => {
    syncValidationToggle(checkbox)
    checkbox.addEventListener("change", () => syncValidationToggle(checkbox))
  })
}

function start() {
  installBootstrapCompat()
  installRailsUjs()
  enhanceToggles()
  installValidationToggles()
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start)
} else {
  start()
}
