import * as React from "react"
import { createRoot, type Root } from "react-dom/client"

export function mountReact(
  id: string,
  element: React.ReactElement
): Root | null {
  const container = document.getElementById(id)
  if (!container) {
    console.error(`Missing React mount point #${id}`)
    return null
  }
  const root = createRoot(container)
  root.render(element)
  return root
}

export function onReady(callback: () => void) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", callback)
  } else {
    callback()
  }
}
