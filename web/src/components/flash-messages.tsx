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
 */
export function FlashMessages({ cookieName, initial }: { cookieName: string; initial: Flash }) {
  const [flash, setFlash] = useState(initial);
  const location = `${usePathname()}?${useSearchParams()}`;
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (handled.current === location) return;
    handled.current = location;
    setFlash(takeFlash(cookieName));
  }, [cookieName, location]);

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
