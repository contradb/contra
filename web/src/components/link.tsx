import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * A link within the site. Unlike next/link it doesn't prefetch by default:
 * pages here are rendered per request, and some list thousands of links.
 */
export function A({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />;
}
