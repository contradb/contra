import { moves } from "@/libfigure";

/** "Rory O'More" -> "rory-omore", for /figures/rory-omore */
export function slugifyMove(move: string): string {
  return move
    .replaceAll("&", "and")
    .replaceAll(" ", "-")
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "");
}

/** The move a slug names, or undefined. Punctuation in move names is optional. */
export function deslugifyMove(slug: string): string | undefined {
  const letters = slug.replaceAll("-and-", " & ").replaceAll("-", " ");
  const pattern = ["", ...Array.from(letters, (c) => c.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")), ""].join("[^a-z0-9]*");
  const regexp = new RegExp(`^${pattern}$`, "i");
  return moves().find((move: string) => regexp.test(move));
}
