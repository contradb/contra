import "server-only";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { choreographers, db } from "@/db";
import { isRecordId } from "@/lib/ids";

/** The choreographer a URL's [id] names, if there is one. */
export const loadChoreographer = cache(async (param: string) => {
  if (!isRecordId(param)) return undefined;
  const [choreographer] = await db.select().from(choreographers).where(eq(choreographers.id, Number(param))).limit(1);
  return choreographer;
});
