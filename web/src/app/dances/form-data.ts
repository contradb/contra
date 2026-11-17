import "server-only";
import { asc, eq } from "drizzle-orm";
import { choreographers, db } from "@/db";
import { type Dance, figuresOf, publishOf } from "@/lib/dances";
import { dialectWithTextTranslated, figureTranslateTextIntoDialect } from "@/lib/dialect";
import { getDialect } from "@/lib/user-dialect";
import { stringInDialect } from "@/libfigure";
import type { DanceFormInitial } from "./dance-form";

/** Everything the dance form needs from the database besides the dance. */
export async function danceFormSupport() {
  const dialect = await getDialect();
  const names = await db.select({ name: choreographers.name }).from(choreographers).orderBy(asc(choreographers.name));
  return {
    dialect,
    // the form's figures hold their free text in the dialect already
    formDialect: dialectWithTextTranslated(dialect),
    choreographerNames: names.map(({ name }) => name),
  };
}

export async function choreographerNameOf(id: number | null): Promise<string> {
  if (id === null) return "";
  const [row] = await db.select({ name: choreographers.name }).from(choreographers).where(eq(choreographers.id, id)).limit(1);
  return row?.name ?? "";
}

/** A stored dance as the form shows it: text in the user's dialect. */
export function formInitialFromDance(
  dance: Pick<Dance, "title" | "startType" | "preamble" | "figuresJson" | "notes" | "hook" | "publish">,
  choreographerName: string,
  dialect: Parameters<typeof stringInDialect>[1],
): DanceFormInitial {
  return {
    title: dance.title,
    choreographerName,
    startType: dance.startType,
    preamble: stringInDialect(dance.preamble, dialect),
    figures: figuresOf(dance).map((figure) => figureTranslateTextIntoDialect(figure, dialect)),
    notes: stringInDialect(dance.notes, dialect),
    hook: stringInDialect(dance.hook, dialect),
    publish: publishOf(dance),
  };
}
