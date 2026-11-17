"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

type Flash = { notice?: string; alert?: string };

function takeFlash(cookieName: string): Flash {
  const entry = document.cookie.split("; ").find((c) => c.startsWith(`${cookieName}=`));
  if (!entry) return {};
  document.cookie = `${cookieName}=; path=/; max-age=0`;
  try {
    return JSON.parse(decodeURIComponent(entry.slice(cookieName.length + 1)));
  } catch {
    return {};
  }
}

/**
 * Shows a flash message once. On each page the visitor lands on, it takes
 * the message out of the cookie, so the following page won't repeat it.
 *
 * An action can also redirect to the very page the visitor is already on
 * (logging out from the front page, say). The location doesn't change then,
 * but the server renders the layout again with the new message in `initial`.
 */
export function FlashMessages({ cookieName, initial }: { cookieName: string; initial: Flash }) {
  const [flash, setFlash] = useState(initial);
  const location = `${usePathname()}?${useSearchParams()}`;
  const handledLocation = useRef<string | null>(null);
  const handledInitial = useRef(initial);

  useEffect(() => {
    const serverSentNewFlash = initial !== handledInitial.current;
    if (!serverSentNewFlash && handledLocation.current === location) return;
    handledInitial.current = initial;
    handledLocation.current = location;
    const fromCookie = takeFlash(cookieName);
    setFlash(serverSentNewFlash ? initial : fromCookie);
  }, [cookieName, location, initial]);

  return (
    <>
      <p className="notice" id="notice">
        {flash.notice}
      </p>
      <p className="alert" id="alert">
        {flash.alert}
      </p>
    </>
  );
}
