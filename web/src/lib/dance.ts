import { alias } from "@/libfigure";
import type { Figure } from "./dialect";

/**
 * The name each figure goes by, e.g. "see saw" for a left-shoulder do si do.
 * Empty figures, which have no move, give null.
 */
export function danceAliases(figures: Figure[]): (string | null)[] {
  return figures.map((figure) => (figure.move ? alias(figure) : null));
}
