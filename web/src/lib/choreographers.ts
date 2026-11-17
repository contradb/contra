import { CHOREOGRAPHER_PUBLISH, type ChoreographerPublish, type choreographers } from "@/db/schema";

export type Choreographer = typeof choreographers.$inferSelect;

/** The publish settings in the order forms list them. */
export const PUBLISH_CHOICES: ChoreographerPublish[] = ["never", "sometimes", "always", "deceased_and_unknown"];

/** A choreographer's wishes about publishing their dances, if known. */
export function publishOf(choreographer: Pick<Choreographer, "publish">): ChoreographerPublish | null {
  const match = PUBLISH_CHOICES.find((key) => CHOREOGRAPHER_PUBLISH[key] === choreographer.publish);
  return match ?? null;
}

/** "deceased_and_unknown" -> "Deceased And Unknown" */
export const titleize = (key: string) => key.replace(/_/g, " ").replace(/\b[a-z]/g, (c) => c.toUpperCase());

/** "deceased_and_unknown" -> "Deceased and unknown" */
export const humanize = (key: string) => key.replace(/_/g, " ").replace(/^[a-z]/, (c) => c.toUpperCase());

/** The website as people read it: without the http:// */
export function websiteLabel(website: string): string {
  return website.replace(/^https?:\/\//, "");
}

/** The website as a link target: with a scheme */
export function websiteUrl(website: string): string {
  return /^https?:\/\//.test(website) ? website : `http://${website}`;
}
