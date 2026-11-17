import "server-only";
import { cookies } from "next/headers";

// A flash is a message shown once, on the next page the visitor sees:
// "Dance was successfully created." The page that shows it also clears it
// (see FlashMessages), because only the browser, an action or a route
// handler can delete a cookie.
export const FLASH_COOKIE = "contradb_flash";

export type Flash = { notice?: string; alert?: string };

/** Call from a server action or route handler, before redirecting. */
export async function setFlash(flash: Flash): Promise<void> {
  (await cookies()).set(FLASH_COOKIE, JSON.stringify(flash), {
    path: "/",
    sameSite: "lax",
    maxAge: 60,
  });
}

export async function readFlash(): Promise<Flash> {
  const raw = (await cookies()).get(FLASH_COOKIE)?.value;
  if (!raw) return {};
  try {
    const { notice, alert } = JSON.parse(raw);
    return {
      notice: typeof notice === "string" ? notice : undefined,
      alert: typeof alert === "string" ? alert : undefined,
    };
  } catch {
    return {};
  }
}
