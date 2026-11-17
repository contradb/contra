"use server";

import { and, count, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { activities, dances, db, duts } from "@/db";
import { deny, isLocalPath } from "@/lib/access";
import { isReadable, isWritable } from "@/lib/dances";
import { setFlash } from "@/lib/flash";
import { getCurrentUser } from "@/lib/session";

/** Delete a dance, then go to `returnTo`. */
export async function deleteDance(danceId: number, returnTo: string): Promise<void> {
  const user = await getCurrentUser();
  const [dance] = await db.select().from(dances).where(eq(dances.id, danceId)).limit(1);
  if (!dance) redirect(isLocalPath(returnTo) ? returnTo : "/");
  if (!isWritable(dance, user)) deny(user ? "not-yours" : "login", `/dances/${danceId}`);

  // Programs refer to the dances in them, and the database won't let a
  // dance go while one does.
  const [{ uses }] = await db.select({ uses: count() }).from(activities).where(eq(activities.danceId, danceId));
  if (uses > 0) {
    await setFlash({
      alert: `'${dance.title}' is in ${uses === 1 ? "a program" : `${uses} programs`}, so it can't be deleted.`,
    });
    redirect(`/dances/${danceId}`);
  }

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
