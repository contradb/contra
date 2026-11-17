import "server-only";
import { asc, eq } from "drizzle-orm";
import { activities, choreographers, dances, db } from "@/db";
import { alphabetical, searchableBy } from "@/lib/dances";
import { danceChoices } from "@/lib/program-edit";
import { getCurrentUser } from "@/lib/session";
import type { InitialActivity } from "./activities-editor";

/** The dances this visitor can put in a program: everything they can search, sketchbooks included. */
export async function danceChoicesForProgramEditor() {
  const viewer = await getCurrentUser();
  const rows = await db
    .select({ id: dances.id, title: dances.title, choreographer: choreographers.name })
    .from(dances)
    .leftJoin(choreographers, eq(choreographers.id, dances.choreographerId))
    .where(searchableBy(viewer, { sketchbook: true }))
    .orderBy(alphabetical, asc(dances.id));
  return danceChoices(rows.map((row) => ({ ...row, choreographer: row.choreographer ?? "" })));
}

/** A program's rows, in order, as the editor starts with them. */
export async function activitiesOfProgram(programId: number): Promise<InitialActivity[]> {
  const rows = await db
    .select({ text: activities.text, danceId: activities.danceId })
    .from(activities)
    .where(eq(activities.programId, programId))
    .orderBy(asc(activities.index));
  return rows.map((row) => ({ text: row.text ?? "", danceId: row.danceId }));
}
