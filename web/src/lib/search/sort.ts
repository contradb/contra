// Sort orders for search results, as the search page's column headers ask
// for them: "titleAchoreographer_nameD" is by title ascending, then by
// choreographer descending.

export const SORT_COLUMNS = [
  "title",
  "choreographer_name",
  "hook",
  "formation",
  "user_name",
  "created_at",
  "updated_at",
  "publish",
] as const;

export type SortColumn = (typeof SORT_COLUMNS)[number];
export type SortTerm = { column: SortColumn; descending: boolean };

export const DEFAULT_SORT: SortTerm[] = [{ column: "created_at", descending: true }];

const TERM = new RegExp(`(${SORT_COLUMNS.join("|")})([AD])`, "g");
const WHOLE = new RegExp(`^((?:${SORT_COLUMNS.join("|")})[AD])*$`);

export function parseSort(sortBy: string): SortTerm[] {
  if (!WHOLE.test(sortBy)) throw new Error(`could not read sort order ${JSON.stringify(sortBy)}`);
  const terms = [...sortBy.matchAll(TERM)].map(([, column, direction]) => ({
    column: column as SortColumn,
    descending: direction === "D",
  }));
  return terms.length ? terms : DEFAULT_SORT;
}
