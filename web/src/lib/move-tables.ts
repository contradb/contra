// Tables of which dances use which moves, for the Figures pages.
import { type Dialect, type Figure, moveSubstitution } from "@/libfigure";
import { danceAliases } from "./dance";

export type DanceWithFigures = { id: number; title: string; figures: Figure[] };

/** Moves, in the order the dialect alphabetizes them, each with the dances it relates to. */
export type MoveTable<D> = Map<string, D[]>;

/** The moves of a dance, by the names its figures go by. Empty figures are left out. */
const movesOf = (dance: DanceWithFigures) => danceAliases(dance.figures).filter((move) => move !== null);

function buildTable<D extends DanceWithFigures>(
  dances: D[],
  dialect: Dialect,
  relatedMoves: (moves: string[]) => Iterable<string>,
): MoveTable<D> {
  const table = new Map<string, D[]>();
  for (const dance of dances) {
    for (const move of new Set(relatedMoves(movesOf(dance)))) {
      const list = table.get(move);
      if (list) list.push(dance);
      else table.set(move, [dance]);
    }
  }
  const sortKey = (move: string) => moveSubstitution(move, dialect).toLowerCase();
  return new Map(
    [...table].sort(([a], [b]) => {
      const [ka, kb] = [sortKey(a), sortKey(b)];
      return ka < kb ? -1 : ka > kb ? 1 : 0;
    }),
  );
}

/** Every move, with the dances that contain it. */
export function moveTable<D extends DanceWithFigures>(dances: D[], dialect: Dialect): MoveTable<D> {
  return buildTable(dances, dialect, (moves) => moves);
}

/** Moves that share a dance with `move`, with those dances. */
export function coappearingTable<D extends DanceWithFigures>(dances: D[], move: string, dialect: Dialect): MoveTable<D> {
  return buildTable(dances, dialect, (moves) => (moves.includes(move) ? moves.filter((m) => m !== move) : []));
}

// A dance repeats, so its last figure comes before its first.
const previous = (moves: string[], index: number) => moves[(index - 1 + moves.length) % moves.length];

/** Moves that come right after `move` in some dance, with those dances. */
export function followingTable<D extends DanceWithFigures>(dances: D[], move: string, dialect: Dialect): MoveTable<D> {
  return buildTable(dances, dialect, (moves) => moves.filter((_, index) => previous(moves, index) === move));
}

/** Moves that come right before `move` in some dance, with those dances. */
export function precedingTable<D extends DanceWithFigures>(dances: D[], move: string, dialect: Dialect): MoveTable<D> {
  return buildTable(dances, dialect, (moves) =>
    moves.flatMap((m, index) => (m === move ? [previous(moves, index)] : [])),
  );
}
