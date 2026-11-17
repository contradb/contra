import { type Dialect, moveSubstitution } from "@/libfigure";
import { slugifyMove } from "@/lib/moves";
import { A } from "./link";

/** A link to a move's page, labelled as the dialect names the move. */
export function MoveLink({ move, dialect }: { move: string; dialect: Dialect }) {
  return <A href={`/figures/${slugifyMove(move)}`}>{moveSubstitution(move, dialect)}</A>;
}

/** Links to several moves, separated by commas. */
export function MoveLinks({ moves, dialect }: { moves: string[]; dialect: Dialect }) {
  return moves.map((move, index) => (
    <span key={move}>
      {index > 0 && ", "}
      <MoveLink move={move} dialect={dialect} />
    </span>
  ));
}
