// Dialects rename moves and dancers ("gyre" -> "shoulder round", "ladles" ->
// "ravens"). Dances are stored in ContraDB's own terms; a dialect is applied
// when a dance is shown, and reversed when a user's edits are saved.
import {
  type Dialect,
  type Figure,
  chooser,
  formalParameters,
  stringInDialect,
} from "@/libfigure";

export type { Dialect, Figure };

export const shoulderRoundDialect: Dialect = {
  moves: { gyre: "%S shoulder round" },
  dancers: {},
};

export function dialectWithTextTranslated(dialect: Dialect): Dialect {
  return { ...dialect, text_in_dialect: true };
}

function isPresent(value: unknown): boolean {
  if (typeof value === "string") return value.trim() !== "";
  return value !== null && value !== undefined && value !== false;
}

/** Indexes of the parameters that hold free text the user typed. */
function isTextParameter(move: string | undefined, index: number): boolean {
  if (!move) return false;
  const formal = formalParameters(move)[index];
  return formal?.ui === chooser("chooser_text");
}

function mapFigureText(figure: Figure, translate: (s: string) => string): Figure {
  const parameterValues = (figure.parameter_values ?? []).map((value, i) =>
    isPresent(value) && isTextParameter(figure.move, i)
      ? translate(value as string)
      : value,
  );
  return {
    ...figure,
    ...(isPresent(figure.note) ? { note: translate(figure.note as string) } : {}),
    parameter_values: parameterValues,
  };
}

/** Translate the free text inside a figure into the dialect, for editing. */
export function figureTranslateTextIntoDialect(figure: Figure, dialect: Dialect): Figure {
  if (dialect.text_in_dialect) {
    throw new Error("this dialect says the figure's text is already translated");
  }
  return mapFigureText(figure, (s) => stringInDialect(s, dialect));
}

/** Undo figureTranslateTextIntoDialect, before saving what a user typed. */
export function figureTranslateTextOutOfDialect(figure: Figure, reverser: DialectReverser): Figure {
  return mapFigureText(figure, (s) => reverser.reverse(s));
}

// A word character, as Ruby's regexps see it: the Rails app that this
// replaces matched substitutions on Unicode word boundaries.
const WORD = "[\\p{L}\\p{M}\\p{N}\\p{Pc}]";
const WORD_BOUNDARY = `(?:(?<=${WORD})(?!${WORD})|(?<!${WORD})(?=${WORD}))`;

function regExpEscape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
}

function stripPercentS(substitution: string): string {
  return substitution.replaceAll("%S", "").trim();
}

function hasUpperCase(s: string): boolean {
  return /\p{Lu}/u.test(s);
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

/** Translates text full of dialect substitutions back into ContraDB's terms. */
export class DialectReverser {
  /** substitution -> term, longest substitution first */
  private readonly inverted: Map<string, string>;
  private readonly regexp: RegExp | null;

  constructor(readonly dialect: Dialect) {
    const pairs = [
      ...Object.entries(dialect.moves),
      ...Object.entries(dialect.dancers),
    ].sort(([, a], [, b]) => b.length - a.length || (b < a ? -1 : b > a ? 1 : 0));
    this.inverted = new Map();
    for (const [term, substitution] of pairs) this.inverted.set(substitution, term);
    const alternatives = [...this.inverted.keys()].map((s) => regExpEscape(stripPercentS(s)));
    this.regexp = alternatives.length
      ? new RegExp(`${WORD_BOUNDARY}(${alternatives.join("|")})${WORD_BOUNDARY}`, "giu")
      : null;
  }

  reverse(text: string | null | undefined): string {
    if (!text || text.trim() === "") return "";
    if (!this.regexp) return text;
    return text.replace(this.regexp, (match) => {
      const lowered = match.toLowerCase();
      let term = this.inverted.get(lowered);
      if (term === undefined) {
        const key = [...this.inverted.keys()].find(
          (k) => stripPercentS(k).toLowerCase() === lowered,
        );
        if (key === undefined) throw new Error(`no dialect entry for ${JSON.stringify(match)}`);
        term = this.inverted.get(key) as string;
      }
      const substitution = (this.dialect.dancers[term] ?? this.dialect.moves[term]).replaceAll("%S", "");
      if (hasUpperCase(term)) return term;
      return hasUpperCase(match) && !hasUpperCase(substitution) ? capitalize(term) : term;
    });
  }
}
