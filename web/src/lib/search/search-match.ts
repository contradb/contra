// A SearchMatch is a run of consecutive figures in a dance that a filter
// matched (the "patch" of ../../../../doc/search.md). Dances repeat, so a
// run can wrap from the last figure around to the first.

export type SearchMatch = {
  /** index of the first figure in the run */
  first: number;
  /** how many figures the run covers; zero for an empty run */
  count: number;
  /** how many figures the dance has */
  nfigures: number;
};

export function searchMatch(first: number, nfigures: number, count = 1): SearchMatch {
  if (nfigures <= 0) throw new Error("It does not make sense to make a SearchMatch on a zero-figure dance");
  if (count < 0) throw new Error("count must be non-negative");
  if (first < 0 || first >= nfigures) throw new Error(`first ${first} should be between 0 and nfigures ${nfigures}`);
  return { first, count, nfigures };
}

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Index of the last figure in the run. */
export const lastOf = (m: SearchMatch) => mod(m.first + m.count - 1, m.nfigures);

/** The figure indexes the run covers, in order. */
export function indexesOf(m: SearchMatch): number[] {
  return Array.from({ length: m.count }, (_, i) => (m.first + i) % m.nfigures);
}

/** Does `tail` start right where `head` ends? */
export const abuts = (head: SearchMatch, tail: SearchMatch) => mod(lastOf(head) + 1, head.nfigures) === tail.first;

/** The two runs joined into one, if `tail` starts where `head` ends. */
export function abut(head: SearchMatch, tail: SearchMatch): SearchMatch | null {
  return abuts(head, tail) ? searchMatch(head.first, head.nfigures, head.count + tail.count) : null;
}

/**
 * A set of SearchMatches, compared by value. An empty set is still a match:
 * the dance passed the filter, with no particular figures to point at.
 */
export class MatchSet implements Iterable<SearchMatch> {
  private readonly byKey = new Map<string, SearchMatch>();

  constructor(matches: Iterable<SearchMatch> = []) {
    for (const match of matches) this.add(match);
  }

  private static key = (m: SearchMatch) => `${m.first},${m.count},${m.nfigures}`;

  add(match: SearchMatch): this {
    this.byKey.set(MatchSet.key(match), match);
    return this;
  }

  has(match: SearchMatch): boolean {
    return this.byKey.has(MatchSet.key(match));
  }

  get size(): number {
    return this.byKey.size;
  }

  [Symbol.iterator](): Iterator<SearchMatch> {
    return this.byKey.values();
  }

  union(other: MatchSet): MatchSet {
    return new MatchSet([...this, ...other]);
  }

  /** Runs in both sets. A run of one figure doesn't intersect a longer run that contains it. */
  intersection(other: MatchSet): MatchSet {
    return new MatchSet([...this].filter((match) => other.has(match)));
  }

  difference(other: MatchSet): MatchSet {
    return new MatchSet([...this].filter((match) => !other.has(match)));
  }

  /** Every figure index any run covers, ascending. */
  indexes(): number[] {
    const all = new Set<number>();
    for (const match of this) for (const index of indexesOf(match)) all.add(index);
    return [...all].sort((a, b) => a - b);
  }

  /** The same figures, as runs of one figure each. */
  diced(): MatchSet {
    return new MatchSet([...this].flatMap((m) => indexesOf(m).map((index) => searchMatch(index, m.nfigures))));
  }
}

/** A one-figure run at every figure. */
export function allFiguresMatch(nfigures: number): MatchSet {
  return new MatchSet(Array.from({ length: nfigures }, (_, i) => searchMatch(i, nfigures)));
}

/** An empty run at every figure: the starting points for building sequences. */
export function allEmptyMatches(nfigures: number): MatchSet {
  return new MatchSet(Array.from({ length: nfigures }, (_, i) => searchMatch(i, nfigures, 0)));
}
