"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { CHOREOGRAPHER_PUBLISH, type ChoreographerPublish, UNKNOWN_CHOREOGRAPHER_ID, choreographers, dances, db } from "@/db";
import { requireAdmin } from "@/lib/access";
import { setFlash } from "@/lib/flash";

export type FormState = { errors: string[] };

/** Create a choreographer, or with an id, update one. Admins only. */
export async function saveChoreographer(id: number | null, _previous: FormState, form: FormData): Promise<FormState> {
  await requireAdmin(id ? `/choreographers/${id}/edit` : "/choreographers/new");
  const name = String(form.get("name") ?? "");
  const publishKey = String(form.get("publish") ?? "");
  const website = String(form.get("website") ?? "");

  const errors: string[] = [];
  if (name.length < 4) errors.push("Name is too short (minimum is 4 characters)");
  if (name.length > 100) errors.push("Name is too long (maximum is 100 characters)");
  const [namesake] = await db.select({ id: choreographers.id }).from(choreographers).where(eq(choreographers.name, name)).limit(1);
  if (namesake && namesake.id !== id) errors.push("Name has already been taken");
  if (errors.length) return { errors };

  const now = new Date();
  const values = {
    name,
    publish: publishKey in CHOREOGRAPHER_PUBLISH ? CHOREOGRAPHER_PUBLISH[publishKey as ChoreographerPublish] : null,
    website,
    updatedAt: now,
  };
  if (id) {
    await db.update(choreographers).set(values).where(eq(choreographers.id, id));
    await setFlash({ notice: "Choreographer was successfully updated." });
  } else {
    [{ id }] = await db.insert(choreographers).values({ ...values, createdAt: now }).returning({ id: choreographers.id });
    await setFlash({ notice: "Choreographer was successfully created." });
  }
  redirect(`/choreographers/${id}`);
}

/** Delete a choreographer; their dances become choreographed by "unknown". Admins only. */
export async function deleteChoreographer(id: number): Promise<void> {
  await requireAdmin("/choreographers");
  if (id !== UNKNOWN_CHOREOGRAPHER_ID) {
    await db.transaction(async (tx) => {
      await tx.update(dances).set({ choreographerId: UNKNOWN_CHOREOGRAPHER_ID }).where(eq(dances.choreographerId, id));
      await tx.delete(choreographers).where(eq(choreographers.id, id));
    });
    await setFlash({ notice: "Choreographer was successfully destroyed." });
  }
  redirect("/choreographers");
}
