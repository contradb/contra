export function csrfToken(): string {
  return (
    document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')
      ?.content ?? ""
  )
}

export function isSuccess(response: Response): boolean {
  return response.ok
}

export async function fetchJson<T>(
  url: string,
  init: RequestInit = {}
): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set("Accept", "application/json")
  if (init.method && init.method.toUpperCase() !== "GET") {
    headers.set("X-CSRF-Token", csrfToken())
  }
  const response = await fetch(url, {
    credentials: "same-origin",
    ...init,
    headers,
  })
  if (!response.ok) {
    throw new Error(`${init.method ?? "GET"} ${url} failed: ${response.status}`)
  }
  const text = await response.text()
  return (text ? JSON.parse(text) : null) as T
}

export async function postForm<T>(
  url: string,
  data: Record<string, string | number | boolean | undefined>
): Promise<T> {
  const body = new URLSearchParams()
  Object.entries(data).forEach(([key, value]) => {
    if (value !== undefined && value !== false && value !== null) {
      body.append(key, String(value))
    }
  })
  return fetchJson<T>(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  })
}

export function queryParams(params: string | undefined): URLSearchParams {
  return new URLSearchParams(params ?? "")
}
