"use server";

import { and, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { DANCE_PUBLISH, choreographers, dances, db, duts } from "@/db";
import { deny, isLocalPath, requireUser } from "@/lib/access";
import { type DanceFormValues, canonicalDanceText, danceErrors, danceFormValues, newChoreographerErrors } from "@/lib/dance-edit";
import { isReadable, isWritable } from "@/lib/dances";
import { setFlash } from "@/lib/flash";
import { getCurrentUser } from "@/lib/session";
import { dialectOfUser } from "@/lib/user-dialect";

/** Delete a dance, then go to `returnTo`. */
export async function deleteDance(danceId: number, returnTo: string): Promise<void> {
  const user = await getCurrentUser();
  const [dance] = await db.select().from(dances).where(eq(dances.id, danceId)).limit(1);
  if (!dance) redirect(isLocalPath(returnTo) ? returnTo : "/");
  if (!isWritable(dance, user)) deny(user ? "not-yours" : "login", `/dances/${danceId}`);

  // Programs refer to the dances in them. As in Rails, deleting a dance that
  // is in a program is left to the database's foreign key to refuse; what to
  // do about that gracefully is a question for later.
  await db.transaction(async (tx) => {
    await tx.delete(duts).where(eq(duts.danceId, danceId));
    await tx.delete(dances).where(eq(dances.id, danceId));
  });
  await setFlash({ notice: "Dance was successfully destroyed." });
  redirect(isLocalPath(returnTo) ? returnTo : "/");
}

/** Put the current user's tag on a dance, or take it off. */
export async function setDanceTag(danceId: number, tagId: number, on: boolean): Promise<{ on: boolean }> {
  const user = await getCurrentUser();
  if (!user) throw new Error("log in to tag dances");
  const [dance] = await db.select().from(dances).where(eq(dances.id, danceId)).limit(1);
  if (!dance || !isReadable(dance, user)) throw new Error("no such dance");

  const mine = and(eq(duts.danceId, danceId), eq(duts.tagId, tagId), eq(duts.userId, user.id));
  if (on) {
    const now = new Date();
    await db
      .insert(duts)
      .values({ danceId, tagId, userId: user.id, createdAt: now, updatedAt: now })
      .onConflictDoNothing();
  } else {
    await db.delete(duts).where(mine);
  }
  return { on };
}

/** What the dance form hands back when the dance couldn't be saved. */
export type DanceFormState = { errors: string[]; values?: DanceFormValues };

/**
 * Create a dance, or with an id, update one. The dance's text arrives in the
 * user's dialect and is stored in ContraDB's own terms. A choreographer who
 * isn't in the database yet is added.
 */
export async function saveDance(danceId: number | null, _previous: DanceFormState, form: FormData): Promise<DanceFormState> {
  const here = danceId === null ? "/dances/new" : `/dances/${danceId}/edit`;
  const user = await requireUser(here);
  if (danceId !== null) {
    const [existing] = await db.select().from(dances).where(eq(dances.id, danceId)).limit(1);
    if (!existing) notFound();
    if (!isWritable(existing, user)) deny("not-yours", `/dances/${danceId}`);
  }

  const values = danceFormValues(form);
  const [choreographer] = await db
    .select({ id: choreographers.id })
    .from(choreographers)
    .where(eq(choreographers.name, values.choreographerName))
    .limit(1);
  const errors = [...danceErrors(values), ...(choreographer ? [] : newChoreographerErrors(values.choreographerName))];
  if (errors.length) return { errors, values };

  const text = canonicalDanceText(values, await dialectOfUser(user.id));
  const now = new Date();
  const savedId = await db.transaction(async (tx) => {
    const choreographerId =
      choreographer?.id ??
      (
        await tx
          .insert(choreographers)
          .values({ name: values.choreographerName, createdAt: now, updatedAt: now })
          .returning({ id: choreographers.id })
      )[0].id;
    const fields = {
      title: values.title,
      choreographerId,
      startType: values.startType,
      publish: DANCE_PUBLISH.indexOf(values.publish),
      updatedAt: now,
      ...text,
    };
    if (danceId !== null) {
      await tx.update(dances).set(fields).where(eq(dances.id, danceId));
      return danceId;
    }
    const [{ id }] = await tx
      .insert(dances)
      .values({ ...fields, userId: user.id, createdAt: now })
      .returning({ id: dances.id });
    return id;
  });

  await setFlash({ notice: `Dance was successfully ${danceId === null ? "created" : "updated"}.` });
  redirect(`/dances/${savedId}`);
}
