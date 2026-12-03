// React entrypoint (was the Webpacker pack app/javascript/packs/search_page.tsx).
// Mounts AdvancedSearch into #root on the search page.

import * as React from "react"
import { createRoot } from "react-dom/client"
import AdvancedSearch from "../advanced-search"

const root = document.getElementById("root")
const dialectElement: any = document.getElementById("dialect-json")
const tagsElement: any = document.getElementById("tag-names-json")

const dialect: Dialect = JSON.parse(dialectElement.textContent)
const tags: string[] = JSON.parse(tagsElement.textContent)

createRoot(root as HTMLElement).render(
  <AdvancedSearch dialect={dialect} tags={tags} />
)
