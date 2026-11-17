"use client";

import dynamic from "next/dynamic";
import type { Dialect } from "@/libfigure";
import type { SignedIn } from "./signed-in-context";

// The search page keeps its state in the browser's session storage and reads
// it as it first renders, so it can only render in the browser.
const AdvancedSearch = dynamic(() => import("./advanced-search"), { ssr: false });

export function SearchApp({ dialect, tags, signedIn }: { dialect: Dialect; tags: string[]; signedIn: SignedIn }) {
  return <AdvancedSearch dialect={dialect} tags={tags} signedIn={signedIn} />;
}
