"use server";

import { eq, inArray } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { activities, dances, db, programs } from "@/db";
import { deny, isLocalPath, requireUser } from "@/lib/access";
import { setFlash } from "@/lib/flash";
import { programFormValues, programTitleErrors } from "@/lib/program-edit";
import { getCurrentUser } from "@/lib/session";

/** Delete a program, then go to `returnTo`. Only its owner may. */
export async function deleteProgram(programId: number, returnTo: string): Promise<void> {
  const user = await getCurrentUser();
  const [program] = await db.select().from(programs).where(eq(programs.id, programId)).limit(1);
  if (!program) redirect(isLocalPath(returnTo) ? returnTo : "/");
  if (program.userId !== user?.id) deny(user ? "not-yours" : "login", `/programs/${programId}`);

  await db.transaction(async (tx) => {
    await tx.delete(activities).where(eq(activities.programId, programId));
    await tx.delete(programs).where(eq(programs.id, programId));
  });
  await setFlash({ notice: "Program was successfully destroyed." });
  redirect(isLocalPath(returnTo) ? returnTo : "/");
}

/** What the program form hands back when the program couldn't be saved. */
export type ProgramFormState = { errors: string[] };

/**
 * Create a program, or with an id, update one (only its owner may). The rows
 * are saved as submitted, in order; an update replaces all of the old ones.
 */
export async function saveProgram(
  programId: number | null,
  _previous: ProgramFormState,
  form: FormData,
): Promise<ProgramFormState> {
  const here = programId === null ? "/programs/new" : `/programs/${programId}/edit`;
  const user = await requireUser(here);
  if (programId !== null) {
    const [existing] = await db.select().from(programs).where(eq(programs.id, programId)).limit(1);
    if (!existing) notFound();
    if (existing.userId !== user.id) deny("not-yours", `/programs/${programId}`);
  }

  const values = programFormValues(form);
  const errors = programTitleErrors(values.title);
  const danceIds = [...new Set(values.activities.flatMap((row) => (row.danceId === null ? [] : [row.danceId])))];
  if (danceIds.length > 0) {
    const found = new Set((await db.select({ id: dances.id }).from(dances).where(inArray(dances.id, danceIds))).map((d) => d.id));
    for (const id of danceIds) if (!found.has(id)) errors.push(`Dance #${id} doesn't exist`);
  }
  if (errors.length) return { errors };

  const now = new Date();
  const savedId = await db.transaction(async (tx) => {
    let id = programId;
    if (id === null) {
      [{ id }] = await tx
        .insert(programs)
        .values({ title: values.title, userId: user.id, createdAt: now, updatedAt: now })
        .returning({ id: programs.id });
    } else {
      await tx.update(programs).set({ title: values.title, updatedAt: now }).where(eq(programs.id, id));
      await tx.delete(activities).where(eq(activities.programId, id));
    }
    if (values.activities.length > 0) {
      await tx.insert(activities).values(
        values.activities.map((row, index) => ({
          programId: id as number,
          index,
          text: row.text,
          danceId: row.danceId,
          createdAt: now,
          updatedAt: now,
        })),
      );
    }
    return id;
  });

  await setFlash({ notice: `Program was successfully ${programId === null ? "created" : "updated"}.` });
  redirect(`/programs/${savedId}`);
}
