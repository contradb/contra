import "libfigure/libfigure" // registers every figure and alias for goodBeatsWithContext()
import { figureBeats, goodBeatsWithContext } from "libfigure/define-figure"
import type { DanceFigure } from "./model"

// The beats menu has duplicate entries on purpose; that is what the Angular
// template offered and the browser selects the first match.
export const BEATS_OPTIONS = [
  8, 16, 0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 16, 20, 24, 32, 48, 64,
]

// Ported verbatim from app/assets/javascripts/dances.js.
export function classesForFigureA1B2(
  figures: DanceFigure[],
  index: number,
  openIndices: number[],
  isTop: boolean
): string {
  const isOpen = openIndices.indexOf(index) >= 0
  const startClasses =
    isTop && indexStartsNewA1B2(figures, index) ? ["new-a1b2"] : []
  // Close the table under the final figure, whether or not the dance adds up
  // to a square 16. A dance that stops partway through a B1/B2 still needs the
  // same bottom rule as one that ends on a phrase boundary.
  const endClasses =
    index === figures.length - 1 && !(isOpen && isTop) ? ["last-a1b2"] : []
  return startClasses.concat(endClasses).join(" ")
}

export function classesForFigureBeats(
  figures: DanceFigure[],
  index: number,
  openIndices: number[],
  isTop: boolean
): string {
  const isOpen = openIndices.indexOf(index) >= 0
  const nextIsOpen = openIndices.indexOf(index + 1) >= 0
  let topBottomClasses: string[]
  if (isTop) {
    topBottomClasses =
      isOpen || nextIsOpen
        ? ["beats-column-top"]
        : ["beats-column-top", "beats-column-bottom"]
  } else {
    // is_bottom and presumably is_open
    topBottomClasses = ["beats-column-bottom"]
  }
  const selectedClasses = isOpen ? ["selected-figure"] : []
  const dangerousBeatsClasses = goodBeatsWithContext(figures, index)
    ? []
    : ["beats-column-danger"]
  return selectedClasses
    .concat(topBottomClasses, dangerousBeatsClasses)
    .join(" ")
}

export function indexStartsNewA1B2(
  figures: DanceFigure[],
  index: number
): boolean {
  let beatStart = 0
  for (let i = 0; i < index; i++) {
    beatStart += figureBeats(figures[i])
  }
  const beatStartIsSquare = beatStart % 16 === 0
  return beatStartIsSquare && figureBeats(figures[index]) > 0
}

export function menuMoveLabel(from: number, to: number): string {
  if (to === from) {
    return "~"
  } else if (to < from) {
    return "Up " + (from - to)
  } else {
    return "Down " + (to - from)
  }
}

const NUMERIC_CHOOSERS = new Set([
  "chooser_beats",
  "chooser_revolutions",
  "chooser_places",
  "chooser_half_or_full",
])

// Select values arrive as strings. The figure JSON wants numbers for the
// numeric choosers and plain strings for everything else (booleans come from
// checkboxes/radios directly).
export function normalizeChooserValue(
  chooserName: string,
  rawValue: string | number
): string | number {
  if (!NUMERIC_CHOOSERS.has(chooserName)) return rawValue
  return typeof rawValue === "number" ? rawValue : Number(rawValue)
}
