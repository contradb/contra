import "server-only";
import { type SQL, eq } from "drizzle-orm";
import type { DanceTableRow } from "@/components/dance-table";
import { choreographers, dances, db, users } from "@/db";
import { alphabetical } from "./dances";

/** The dances matching `where`, by title, with what a dance table shows. */
export function danceTableRows(where: SQL | undefined): Promise<DanceTableRow[]> {
  return db
    .select({
      id: dances.id,
      title: dances.title,
      startType: dances.startType,
      userId: dances.userId,
      userName: users.name,
      choreographerId: dances.choreographerId,
      choreographerName: choreographers.name,
    })
    .from(dances)
    .leftJoin(choreographers, eq(choreographers.id, dances.choreographerId))
    .leftJoin(users, eq(users.id, dances.userId))
    .where(where)
    .orderBy(alphabetical);
}
