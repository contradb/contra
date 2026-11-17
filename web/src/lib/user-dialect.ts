import "server-only";
import { cache } from "react";
import { asc, eq } from "drizzle-orm";
import { db, idioms, IDIOM_DANCER, IDIOM_MOVE } from "@/db";
import { defaultDialect, type Dialect } from "@/libfigure";
import { getCurrentUser } from "./session";

/** A user's renames of moves and dancers, gathered into a dialect. */
export async function dialectOfUser(userId: number): Promise<Dialect> {
  const rows = await db.select().from(idioms).where(eq(idioms.userId, userId)).orderBy(asc(idioms.id));
  const dialect: Dialect = { moves: {}, dancers: {} };
  for (const idiom of rows) {
    if (idiom.type === IDIOM_MOVE) dialect.moves[idiom.term] = idiom.substitution;
    else if (idiom.type === IDIOM_DANCER) dialect.dancers[idiom.term] = idiom.substitution;
  }
  return dialect;
}

/** The dialect to show this request's pages in. */
export const getDialect = cache(async (): Promise<Dialect> => {
  const user = await getCurrentUser();
  return user ? dialectOfUser(user.id) : defaultDialect;
});
