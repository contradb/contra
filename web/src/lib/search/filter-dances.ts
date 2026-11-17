import "server-only";
import { asc, desc, eq } from "drizzle-orm";
import { DANCE_PUBLISH, choreographers, dances, db, duts, tags, users } from "@/db";
import { type Dialect, figureToHtml, stringInDialect } from "@/libfigure";
import { type Viewer, figuresOf, publishWord, searchableBy } from "../dances";
import { type Filter, type SearchableDance, matchingFigures } from "./matching-figures";
import type { MatchSet } from "./search-match";
import { type SortColumn, parseSort } from "./sort";

export type DanceResult = {
  id: number;
  title: string;
  choreographer_id: number | null;
  choreographer_name: string | null;
  formation: string;
  hook: string;
  user_id: number | null;
  user_name: string | null;
  created_at: string;
  updated_at: string;
  publish: string;
  matching_figures_html: string;
};

export type SearchResults = {
  numberSearched: number;
  numberMatching: number;
  dances: DanceResult[];
};

const SORT_COLUMN = {
  title: dances.title,
  choreographer_name: choreographers.name,
  hook: dances.hook,
  formation: dances.startType,
  user_name: users.name,
  created_at: dances.createdAt,
  updated_at: dances.updatedAt,
  publish: dances.publish,
} satisfies Record<SortColumn, unknown>;

function matchingFiguresHtml(matches: MatchSet, dance: SearchableDance, dialect: Dialect): string {
  const indexes = matches.indexes();
  if (indexes.length === dance.figures.length) return "whole dance";
  return indexes.map((index) => figureToHtml(dance.figures[index], dialect)).join("<br>");
}

type Options = {
  dialect: Dialect;
  viewer: Viewer;
  count?: number;
  offset?: number;
  sortBy?: string;
};

/**
 * Search the dances the viewer may see. Returns one page of the dances that
 * pass the filter, and how many passed in all.
 */
export async function filterDances(
  filter: Filter,
  { dialect, viewer, count = 10, offset = 0, sortBy = "" }: Options,
): Promise<SearchResults> {
  const order = parseSort(sortBy).map((term) => (term.descending ? desc : asc)(SORT_COLUMN[term.column]));
  const [rows, taggings] = await Promise.all([
    db
      .select({ dance: dances, choreographerName: choreographers.name, userName: users.name })
      .from(dances)
      .leftJoin(choreographers, eq(choreographers.id, dances.choreographerId))
      .leftJoin(users, eq(users.id, dances.userId))
      .where(searchableBy(viewer, { sketchbook: true }))
      .orderBy(...order, asc(dances.id)),
    db
      .select({ danceId: duts.danceId, userId: duts.userId, name: tags.name })
      .from(duts)
      .innerJoin(tags, eq(tags.id, duts.tagId)),
  ]);
  const tagsByDance = Map.groupBy(taggings, (tagging) => tagging.danceId);
  const env = { userId: viewer?.id ?? null, dialect };

  let numberMatching = 0;
  const results: DanceResult[] = [];
  for (const { dance, choreographerName, userName } of rows) {
    const searchable: SearchableDance = {
      title: dance.title,
      startType: dance.startType,
      hook: dance.hook,
      publish: DANCE_PUBLISH[dance.publish],
      userId: dance.userId,
      userName,
      choreographerName,
      figures: figuresOf(dance),
      tags: tagsByDance.get(dance.id) ?? [],
    };
    const matches = matchingFigures(filter, searchable, env);
    if (!matches) continue;
    numberMatching++;
    if (numberMatching <= offset || numberMatching > offset + count) continue;
    results.push({
      id: dance.id,
      title: dance.title,
      choreographer_id: dance.choreographerId,
      choreographer_name: choreographerName,
      formation: dance.startType,
      hook: stringInDialect(dance.hook, dialect),
      user_id: dance.userId,
      user_name: userName,
      created_at: dance.createdAt.toISOString(),
      updated_at: dance.updatedAt.toISOString(),
      publish: publishWord(DANCE_PUBLISH[dance.publish]),
      matching_figures_html: matchingFiguresHtml(matches, searchable, dialect),
    });
  }
  return { numberSearched: rows.length, numberMatching, dances: results };
}
