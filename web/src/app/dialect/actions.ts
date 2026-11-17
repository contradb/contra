"use server";

import { and, asc, eq, inArray } from "drizzle-orm";
import { IDIOM_DANCER, IDIOM_MOVE, db, idioms } from "@/db";
import { requireUser } from "@/lib/access";
import { idiomsOfUser } from "@/lib/user-dialect";
import { type IdiomRecord, ROLE_TERMS, idiomKind, roleSubstitutions } from "@/lib/dialect-editor";

/** What the editor hears back from a change: the user's idioms as they now are, or that it didn't work. */
export type DialectResult = { ok: true; idioms: IdiomRecord[] } | { ok: false };

/** What it hears back from saving one idiom. */
export type IdiomResult = { ok: true; idiom: IdiomRecord } | { ok: false };

const NOT_OK = { ok: false } as const;

/** Give a user's term this substitution, adding the idiom if they don't have one yet. */
async function upsertIdiom(userId: number, term: string, substitution: string): Promise<IdiomRecord> {
  const kind = idiomKind(term);
  if (!kind) throw new Error(`can not guess idiom type from term ${JSON.stringify(term)}`);
  const now = new Date();
  const [existing] = await db
    .select()
    .from(idioms)
    .where(and(eq(idioms.userId, userId), eq(idioms.term, term)))
    .orderBy(asc(idioms.id))
    .limit(1);
  if (existing) {
    await db.update(idioms).set({ substitution, updatedAt: now }).where(eq(idioms.id, existing.id));
    return { id: existing.id, term, substitution };
  }
  const [{ id }] = await db
    .insert(idioms)
    .values({
      type: kind === "move" ? IDIOM_MOVE : IDIOM_DANCER,
      term,
      substitution,
      userId,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: idioms.id });
  return { id, term, substitution };
}

function isBlank(s: unknown): boolean {
  return typeof s !== "string" || s.trim() === "";
}

/** Call the dancers whatever the user likes: "ladle" -> "robin", "first ladle" -> "first robin", ... */
export async function setRoles(names: {
  gentlespoon: string;
  gentlespoons: string;
  ladle: string;
  ladles: string;
}): Promise<DialectResult> {
  const user = await requireUser("/dialect");
  if (Object.values(names).some(isBlank)) return NOT_OK;
  for (const [term, substitution] of Object.entries(roleSubstitutions(names))) {
    await upsertIdiom(user.id, term, substitution);
  }
  return { ok: true, idioms: await idiomsOfUser(user.id) };
}

/** Back to gentlespoons and ladles. Other idioms stay. */
export async function restoreRoles(): Promise<DialectResult> {
  const user = await requireUser("/dialect");
  await db.delete(idioms).where(and(eq(idioms.userId, user.id), inArray(idioms.term, ROLE_TERMS)));
  return { ok: true, idioms: await idiomsOfUser(user.id) };
}

/** What to say instead of "gyre". */
export async function setGyre(substitution: string): Promise<DialectResult> {
  const user = await requireUser("/dialect");
  if (isBlank(substitution)) return NOT_OK;
  await upsertIdiom(user.id, "gyre", substitution);
  return { ok: true, idioms: await idiomsOfUser(user.id) };
}

/** Throw the whole dialect away. */
export async function restoreDefaultDialect(): Promise<DialectResult> {
  const user = await requireUser("/dialect");
  await db.delete(idioms).where(eq(idioms.userId, user.id));
  return { ok: true, idioms: [] };
}

/** Save the substitution for one term: add the idiom, or if it has an id, change it. */
export async function saveIdiom(id: number | null, term: string, substitution: string): Promise<IdiomResult> {
  const user = await requireUser("/dialect");
  if (isBlank(substitution) || !idiomKind(term)) return NOT_OK;
  if (id === null) return { ok: true, idiom: await upsertIdiom(user.id, term, substitution) };

  const [mine] = await db
    .select({ id: idioms.id, term: idioms.term })
    .from(idioms)
    .where(and(eq(idioms.id, id), eq(idioms.userId, user.id)))
    .limit(1);
  if (!mine) return NOT_OK;
  await db.update(idioms).set({ substitution, updatedAt: new Date() }).where(eq(idioms.id, id));
  return { ok: true, idiom: { id, term: mine.term, substitution } };
}

/** Delete one of the user's idioms. */
export async function deleteIdiom(id: number): Promise<{ ok: boolean }> {
  const user = await requireUser("/dialect");
  const deleted = await db
    .delete(idioms)
    .where(and(eq(idioms.id, id), eq(idioms.userId, user.id)))
    .returning({ id: idioms.id });
  return { ok: deleted.length > 0 };
}
