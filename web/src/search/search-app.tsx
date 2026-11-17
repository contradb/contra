"use client";

import dynamic from "next/dynamic";
import type { Dialect } from "@/libfigure";

// The search page keeps its state in the browser's session storage and reads
// it as it first renders, so it can only render in the browser.
const AdvancedSearch = dynamic(() => import("./advanced-search"), { ssr: false });

export function SearchApp({ dialect, tags }: { dialect: Dialect; tags: string[] }) {
  return <AdvancedSearch dialect={dialect} tags={tags} />;
}
