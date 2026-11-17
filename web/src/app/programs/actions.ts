"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { activities, db, programs } from "@/db";
import { deny, isLocalPath } from "@/lib/access";
import { setFlash } from "@/lib/flash";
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
