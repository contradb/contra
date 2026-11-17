// The logic behind the dialect editor, apart from the React that shows it.
import {
  type Dialect,
  dancers,
  dialectIsOneToOne,
  dialectOverloadedSubstitutions,
  moves,
  slugifyTerm,
} from "@/libfigure";

/** One idiom the user has stored: "ladles" -> "ravens". */
export type IdiomRecord = { id: number; term: string; substitution: string };

export type IdiomKind = "move" | "dancers";

/** Is this a move or some dancers? Anything else can't be an idiom. */
export function idiomKind(term: string): IdiomKind | null {
  if (moves().includes(term)) return "move";
  if (dancers().includes(term)) return "dancers";
  return null;
}

/** The id the editor's text field for a term has: "first ladle" -> "first-ladle-substitution" */
export function substitutionFieldId(term: string): string {
  return `${slugifyTerm(term)}-substitution`;
}

/** The roles of the dancers, and what they are called in each of the preset dialects. */
export type RoleNames = { gentlespoon: string; gentlespoons: string; ladle: string; ladles: string };

export const ROLE_PRESETS: { id: string; label: string; names: RoleNames }[] = [
  { id: "gents-ladies", label: "gents & ladies", names: { gentlespoon: "gent", gentlespoons: "gents", ladle: "lady", ladles: "ladies" } },
  { id: "larks-ravens", label: "larks & ravens", names: { gentlespoon: "lark", gentlespoons: "larks", ladle: "raven", ladles: "ravens" } },
  { id: "larks-robins", label: "larks & robins", names: { gentlespoon: "lark", gentlespoons: "larks", ladle: "robin", ladles: "robins" } },
  { id: "leads-follows", label: "leads & follows", names: { gentlespoon: "lead", gentlespoons: "leads", ladle: "follow", ladles: "follows" } },
  { id: "men-women", label: "men & women", names: { gentlespoon: "man", gentlespoons: "men", ladle: "woman", ladles: "women" } },
];

/** Every dancer term that a role preset sets, with what it's set to. */
export function roleSubstitutions({ gentlespoon, gentlespoons, ladle, ladles }: RoleNames): Record<string, string> {
  return {
    ladle,
    ladles,
    "first ladle": `first ${ladle}`,
    "second ladle": `second ${ladle}`,
    gentlespoon,
    gentlespoons,
    "first gentlespoon": `first ${gentlespoon}`,
    "second gentlespoon": `second ${gentlespoon}`,
  };
}

/** The terms the role presets are about. */
export const ROLE_TERMS: string[] = Object.keys(roleSubstitutions({ gentlespoon: "", gentlespoons: "", ladle: "", ladles: "" }));

type Term = { term: string; substitution: string };

/** Which of the role radio buttons is lit? At most one. "gentlespoons-ladles" is no substitutions at all. */
export function checkedRolePreset(idioms: Term[]): string | null {
  if (!idioms.some((idiom) => ROLE_TERMS.includes(idiom.term))) return "gentlespoons-ladles";
  for (const preset of ROLE_PRESETS) {
    const wanted = Object.entries(roleSubstitutions(preset.names));
    const matches = wanted.every(([term, substitution]) => idioms.find((idiom) => idiom.term === term)?.substitution === substitution);
    if (matches) return preset.id;
  }
  return null;
}

/** The idioms as a dialect that libfigure understands. Terms that are neither a move nor dancers are left out. */
export function dialectOfIdioms(idioms: Term[]): Dialect {
  const dialect: Dialect = { moves: {}, dancers: {} };
  for (const { term, substitution } of idioms) {
    const kind = idiomKind(term);
    if (kind === "move") dialect.moves[term] = substitution;
    else if (kind === "dancers") dialect.dancers[term] = substitution;
  }
  return dialect;
}

/** Terms that share a substitution, in a form to list: [["ladles", "ravens"], ["gyre", "ravens"]] */
export function overloadedSubstitutions(idioms: Term[]): { term: string; substitution: string }[] {
  const dialect = dialectOfIdioms(idioms);
  if (dialectIsOneToOne(dialect)) return [];
  const overloaded = dialectOverloadedSubstitutions(dialect);
  return Object.entries(overloaded).flatMap(([substitution, terms]) => terms.map((term) => ({ term, substitution })));
}

/** What the gyre substitution is, for the "currently using" line. */
export function gyreSubstitutionToShow(idioms: Term[]): string {
  const substitution = idioms.find((idiom) => idiom.term === "gyre")?.substitution ?? "";
  return substitution.trim() === "" ? "gyre" : substitution;
}
