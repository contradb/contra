// Decides whether a dance passes a search filter, and which of its figures
// the filter matched. Filters are nested arrays, lisp-style:
//
//   ["and", ["figure", "chain"], ["no", ["figure", "hey"]]]
//
// See ../../../../doc/search.md. Ported from the Rails app's
// lib/filter_dances.rb.
import {
  type Dialect,
  type Figure,
  type FormalParameter,
  aliasFilter,
  chooser,
  dancersCategoryHash,
  deAliasMove,
  formalParamIsDancers,
  formalParameters,
  heyLengthMeetTimes,
  moves,
  stringInDialect,
} from "@/libfigure";
import {
  MatchSet,
  abut,
  allEmptyMatches,
  allFiguresMatch,
  searchMatch,
} from "./search-match";

export type Filter = unknown[];

/** What the filters need to know about a dance. */
export type SearchableDance = {
  title: string;
  startType: string;
  hook: string;
  /** "off", "sketchbook" or "all" */
  publish: string;
  userId: number | null;
  userName: string | null;
  choreographerName: string | null;
  figures: Figure[];
  /** one entry per tagging of this dance by some user */
  tags: { name: string; userId: number }[];
};

export type FilterEnv = {
  /** the id of whoever is searching, or null */
  userId: number | null;
  dialect: Dialect;
};

/** A match (possibly of no particular figures), or null for no match. */
type Result = MatchSet | null;
type Matcher = (filter: Filter, dance: SearchableDance, env: FilterEnv) => Result;

const matched = () => new MatchSet();
const nonEmpty = (set: Result): Result => (set && set.size > 0 ? set : null);
const includesIgnoringCase = (haystack: string | null, needle: unknown) =>
  (haystack ?? "").toLowerCase().includes(String(needle).toLowerCase());

/** How values compare when a filter and a dance are matched as text. */
const asText = (value: unknown) => (value === null || value === undefined ? "" : String(value));
const asNumber = (value: unknown) => Number.parseFloat(String(value ?? "")) || 0;

function paramPassesFilter(formal: FormalParameter, danceParam: unknown, paramFilter: unknown): boolean {
  const uses = (name: Parameters<typeof chooser>[0]) => formal.ui === chooser(name);
  if (uses("chooser_text")) {
    if (paramFilter === "") return true;
    const keywords = String(paramFilter).split(/\s+/).filter(Boolean);
    return keywords.some((keyword) => asText(danceParam).includes(keyword));
  }
  if (uses("chooser_half_or_full")) {
    return paramFilter === "*" || asNumber(paramFilter) === asNumber(danceParam);
  }
  if (formalParamIsDancers(formal)) {
    // "neighbors" finds "next neighbors" too: dancers are filtered by category
    const category = dancersCategoryHash[danceParam as string] ?? danceParam;
    return paramFilter === "*" || category === paramFilter;
  }
  if (paramFilter === "*" || asText(paramFilter) === asText(danceParam)) return true;
  if (uses("chooser_hey_length")) {
    // exact matches on "half" and "full" were handled just above
    if (danceParam === "half" || danceParam === "full") return false;
    const meetTimes = heyLengthMeetTimes(danceParam as string);
    return (
      (paramFilter === "less than half" && meetTimes <= 1) ||
      (paramFilter === "between half and full" && meetTimes === 2)
    );
  }
  return false;
}

/** Is this the figure where the dancers move on to new neighbors? */
const hasProgression = (figure: Figure) =>
  figure.progression !== null && figure.progression !== undefined && (figure.progression as unknown) !== false;

const FORMATIONS: Record<string, RegExp> = {
  improper: /improper/i,
  "Becket *": /Becket/i,
  "Becket cw": /Becket(?!.*ccw).*$/im,
  "Becket ccw": /Becket ccw/i,
  proper: /^proper/im,
};

const COMPARISONS: Record<string, (l: number, r: number) => boolean> = {
  "≥": (l, r) => l >= r,
  "≤": (l, r) => l <= r,
  "≠": (l, r) => l !== r,
  "=": (l, r) => l === r,
  ">": (l, r) => l > r,
  "<": (l, r) => l < r,
};

function evalNumeric(expression: Filter, dance: SearchableDance, env: FilterEnv): number {
  const [op, argument] = expression;
  switch (op) {
    case "constant": {
      if (typeof argument === "number") return Math.trunc(argument);
      const text = String(argument).trim();
      if (!/^[+-]?\d+$/.test(text)) throw new Error(`${JSON.stringify(argument)} is not a whole number`);
      return Number(text);
    }
    case "tag":
      return dance.tags.filter((tag) => tag.name === argument).length;
    case "count-matches":
      return matchingFigures(argument as Filter, dance, env)?.size ?? 0;
    default:
      throw new Error(`I do not know how to evaluate ${op} expressions to a number.`);
  }
}

const and: Matcher = (filter, dance, env) => {
  const subfilters = filter.slice(1) as Filter[];
  let result: MatchSet | null = null;
  for (const subfilter of subfilters) {
    const matches = matchingFigures(subfilter, dance, env);
    if (!matches) return null;
    result = result ? result.intersection(matches) : matches;
  }
  return result ?? matched();
};

const MATCHERS: Record<string, Matcher> = {
  figure(filter, dance) {
    const filterMove = filter[1] as string;
    const nfigures = dance.figures.length;
    if (filterMove === "*") return nfigures > 0 ? allFiguresMatch(nfigures) : null;
    if (nfigures === 0) return null;
    const canonical = deAliasMove(filterMove);
    const formals = moves().includes(filterMove) ? formalParameters(filterMove) : [];
    // Searching for an alias with no parameters given means the parameters
    // that make it that alias: a "see saw" is a left-shoulder do si do.
    let paramFilters = filter.slice(2);
    if (canonical !== filterMove && paramFilters.length === 0) paramFilters = aliasFilter(filterMove);
    const matches = new MatchSet();
    dance.figures.forEach((figure, index) => {
      const actuals = figure.parameter_values ?? [];
      const itMatches =
        figure.move === canonical &&
        paramFilters.every((paramFilter, i) => paramPassesFilter(formals[i], actuals[i], paramFilter));
      if (itMatches) matches.add(searchMatch(index, nfigures));
    });
    return nonEmpty(matches);
  },

  formation(filter, dance) {
    const formation = filter[1] as string;
    if (formation === "everything else") {
      return Object.values(FORMATIONS).some((re) => re.test(dance.startType)) ? null : matched();
    }
    const re = FORMATIONS[formation];
    if (!re) throw new Error(`unrecognised formation filter ${JSON.stringify(formation)}`);
    return re.test(dance.startType) ? matched() : null;
  },

  progression(_filter, dance) {
    const nfigures = dance.figures.length;
    const matches = new MatchSet();
    dance.figures.forEach((figure, index) => {
      if (hasProgression(figure)) matches.add(searchMatch(index, nfigures));
    });
    return nonEmpty(matches);
  },

  progress_with: (filter, dance, env) => matchingFigures(["&", ["progression"], filter[1]], dance, env),

  if(filter, dance, env) {
    const [, condition, then, otherwise] = filter as Filter[];
    if (matchingFigures(condition, dance, env)) return matchingFigures(then, dance, env);
    return otherwise ? matchingFigures(otherwise, dance, env) : null;
  },

  no: (filter, dance, env) =>
    matchingFigures(filter[1] as Filter, dance, env) ? null : allFiguresMatch(dance.figures.length),

  all(filter, dance, env) {
    const matches = matchingFigures(filter[1] as Filter, dance, env);
    if (dance.figures.length === 0) return matched();
    if (matches && matches.indexes().length === dance.figures.length) return matches;
    return null;
  },

  or(filter, dance, env) {
    let matches: MatchSet | null = null;
    for (const subfilter of filter.slice(1) as Filter[]) {
      const found = matchingFigures(subfilter, dance, env);
      if (found) matches = matches ? matches.union(found) : found;
    }
    return matches;
  },

  and,

  /** "&": like "and", but some figure has to satisfy every subfilter at once */
  figurewise_and: (filter, dance, env) => nonEmpty(and(filter, dance, env)),

  /** the figures that the subfilter doesn't match */
  not(filter, dance, env) {
    const excluded = matchingFigures(filter[1] as Filter, dance, env) ?? new MatchSet();
    return nonEmpty(allFiguresMatch(dance.figures.length).difference(excluded.diced()));
  },

  /** the subfilters matching one after another, on consecutive figures */
  then(filter, dance, env) {
    let sequences = allEmptyMatches(dance.figures.length);
    for (const subfilter of filter.slice(1) as Filter[]) {
      const matches = matchingFigures(subfilter, dance, env);
      if (!matches) return null;
      const longer = new MatchSet();
      for (const head of sequences) {
        for (const tail of matches) {
          const joined = abut(head, tail);
          if (joined) longer.add(joined);
        }
      }
      if (longer.size === 0) return null;
      sequences = longer;
    }
    return sequences;
  },

  title: (filter, dance) => (includesIgnoringCase(dance.title, filter[1]) ? matched() : null),
  choreographer: (filter, dance) => (includesIgnoringCase(dance.choreographerName, filter[1]) ? matched() : null),
  user: (filter, dance) => (includesIgnoringCase(dance.userName, filter[1]) ? matched() : null),
  hook: (filter, dance, env) =>
    includesIgnoringCase(stringInDialect(dance.hook, env.dialect), filter[1]) ? matched() : null,
  publish: (filter, dance) => (dance.publish === filter[1] ? matched() : null),
  by_me: (_filter, dance, env) => (dance.userId === env.userId ? matched() : null),

  compare(filter, dance, env) {
    const [, left, comparison, right] = filter;
    const compare = COMPARISONS[comparison as string];
    if (!compare) throw new Error(`${JSON.stringify(comparison)} is not a comparison`);
    return compare(evalNumeric(left as Filter, dance, env), evalNumeric(right as Filter, dance, env)) ? matched() : null;
  },

  my_tag: (filter, dance, env) =>
    env.userId !== null && dance.tags.some((tag) => tag.name === filter[1] && tag.userId === env.userId)
      ? matched()
      : null,
};

/** The figures of `dance` that `filter` matches, or null if the dance doesn't pass. */
export function matchingFigures(filter: Filter, dance: SearchableDance, env: FilterEnv): Result {
  if (!Array.isArray(filter)) throw new Error(`${JSON.stringify(filter)} is not a filter`);
  // "progress-with" and "progress_with" are the same operator
  const operator = filter[0] === "&" ? "figurewise_and" : String(filter[0]).replaceAll("-", "_");
  if (!Object.hasOwn(MATCHERS, operator)) {
    throw new Error(`${JSON.stringify(filter[0])} is not a valid operator in ${JSON.stringify(filter)}`);
  }
  return MATCHERS[operator](filter, dance, env);
}
