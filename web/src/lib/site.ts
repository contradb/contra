import "server-only";
import { getEnv } from "@/env";

/** The site's public address, for links that leave the site (in emails). */
export function siteUrl(): string {
  return getEnv("SITE_URL").replace(/\/$/, "");
}
