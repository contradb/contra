import "server-only";
import { db, dances } from "@/db";
import { type Viewer, figuresOf, readableBy } from "./dances";
import type { DanceWithFigures } from "./move-tables";

/** Every dance the viewer may read, with its figures parsed. */
export async function readableDancesWithFigures(viewer: Viewer): Promise<DanceWithFigures[]> {
  const rows = await db
    .select({ id: dances.id, title: dances.title, figuresJson: dances.figuresJson })
    .from(dances)
    .where(readableBy(viewer));
  return rows.map((row) => ({ id: row.id, title: row.title, figures: figuresOf(row) }));
}
