import "server-only";
import { type SQL, eq, ne, or, sql } from "drizzle-orm";
import { DANCE_PUBLISH, type DancePublish, dances } from "@/db/schema";
import type { Figure } from "@/libfigure";
import type { User } from "./session";

export type Dance = typeof dances.$inferSelect;

/** Whoever is looking: the logged-in user, or null for a visitor. */
export type Viewer = Pick<User, "id" | "admin"> | null;

export const publishOf = (dance: Pick<Dance, "publish">): DancePublish => DANCE_PUBLISH[dance.publish];

export function figuresOf(dance: Pick<Dance, "figuresJson">): Figure[] {
  return JSON.parse(dance.figuresJson);
}

const OFF = DANCE_PUBLISH.indexOf("off");
const ALL = DANCE_PUBLISH.indexOf("all");

const owns = (dance: Pick<Dance, "userId">, viewer: Viewer) =>
  viewer !== null && (viewer.admin || dance.userId === viewer.id);

/** May the viewer open this dance's page? Anyone may, unless it's private. */
export function isReadable(dance: Pick<Dance, "publish" | "userId">, viewer: Viewer): boolean {
  return publishOf(dance) !== "off" || owns(dance, viewer);
}

/**
 * Does the dance show up in listings for this viewer? Sketchbook dances
 * only do where the listing asks for them.
 */
export function isSearchable(
  dance: Pick<Dance, "publish" | "userId">,
  viewer: Viewer,
  { sketchbook = false } = {},
): boolean {
  const publish = publishOf(dance);
  return publish === "all" || (sketchbook && publish === "sketchbook") || owns(dance, viewer);
}

const everything = sql`true`;

/** isReadable, as a WHERE clause */
export function readableBy(viewer: Viewer): SQL {
  if (viewer?.admin) return everything;
  const published = ne(dances.publish, OFF);
  return viewer ? (or(published, eq(dances.userId, viewer.id)) as SQL) : published;
}

/** isSearchable, as a WHERE clause */
export function searchableBy(viewer: Viewer, { sketchbook = false } = {}): SQL {
  if (viewer?.admin) return everything;
  const published = sketchbook ? ne(dances.publish, OFF) : eq(dances.publish, ALL);
  return viewer ? (or(published, eq(dances.userId, viewer.id)) as SQL) : published;
}

/** ORDER BY for listing dances by title */
export const alphabetical = sql`lower(${dances.title})`;

/** Who may edit or delete a dance: its owner, and admins. */
export function isWritable(dance: Pick<Dance, "userId">, viewer: Viewer): boolean {
  return owns(dance, viewer);
}

export function publishString(publish: DancePublish): string {
  return { off: "private", sketchbook: "shared to sketchbook", all: "shared everywhere" }[publish];
}

export function publishWord(publish: DancePublish): string {
  return { off: "private", sketchbook: "sketchbook", all: "everywhere" }[publish];
}
