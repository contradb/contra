import "server-only";

/** The site's public address, for links that leave the site (in emails). */
export function siteUrl(): string {
  const url = process.env.SITE_URL;
  if (url) return url.replace(/\/$/, "");
  if (process.env.NODE_ENV === "production") throw new Error("SITE_URL must be set");
  return "http://localhost:3001";
}
