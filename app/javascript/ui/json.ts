// Read the JSON payloads the server embeds for the page. The legacy pages
// used hidden <div>s whose textContent is HTML-decoded; new pages use
// <script type="application/json"> tags, whose textContent is raw JSON.
export function readJson<T>(id: string): T | null {
  const element = document.getElementById(id)
  if (!element) return null
  const text = element.textContent?.trim()
  if (!text) return null
  try {
    return JSON.parse(text) as T
  } catch (error) {
    console.error(`Could not parse JSON from #${id}`, error)
    return null
  }
}

export function readJsonOr<T>(id: string, fallback: T): T {
  return readJson<T>(id) ?? fallback
}
