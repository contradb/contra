// Compares this app's libfigure with the Rails app's, for every dance.
//
//   bin/rails runner web/scripts/parity/dump_libfigure.rb /somewhere/rails.json
//   cd web && LIBFIGURE_DUMP=/somewhere/rails.json npm run parity
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import * as lf from "@/libfigure";
import { danceAliases } from "@/lib/dance";
import { type Dialect, type Figure, figureTranslateTextIntoDialect } from "@/lib/dialect";
import { slugifyMove } from "@/lib/moves";

const dumpPath = process.env.LIBFIGURE_DUMP;

type Json = unknown;

/** Rails and JSON disagree about undefined, functions and -0. Level them. */
function normalize(value: Json): Json {
  if (value === undefined || value === null) return null;
  if (typeof value === "function") return null;
  if (typeof value === "string") return value.startsWith("#<MiniRacer::JavaScriptFunction") ? null : value;
  if (Array.isArray(value)) return value.map(normalize);
  if (typeof value === "object") {
    const out: Record<string, Json> = {};
    for (const key of Object.keys(value as object).sort()) {
      const v = normalize((value as Record<string, Json>)[key]);
      if (v !== null) out[key] = v;
    }
    return out;
  }
  return value;
}

function attempt(fn: () => Json): Json {
  try {
    return fn();
  } catch {
    return "ERROR";
  }
}

const isRailsError = (v: Json) => typeof v === "string" && v.startsWith("ERROR: ");

class Tally {
  checked = 0;
  mismatches: string[] = [];
  compare(label: string, rails: Json, ours: Json) {
    this.checked++;
    const r = isRailsError(rails) ? "ERROR" : normalize(rails);
    const o = normalize(ours);
    const a = JSON.stringify(r);
    const b = JSON.stringify(o);
    if (a !== b) this.mismatches.push(`${label}\n  rails: ${a.slice(0, 300)}\n  ours:  ${b.slice(0, 300)}`);
  }
  report() {
    const kinds = new Map<string, number>();
    for (const m of this.mismatches) {
      const kind = m.split("\n")[0].replace(/\d+/g, "#");
      kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
    }
    return { checked: this.checked, mismatches: this.mismatches.length, kinds: Object.fromEntries(kinds) };
  }
}

test.skipIf(!dumpPath)("libfigure agrees with the Rails app on every dance", () => {
  const dump = JSON.parse(readFileSync(dumpPath as string, "utf8"));
  const tally = new Tally();
  const g = dump.global;

  tally.compare("moves", g.moves, lf.moves());
  tally.compare("dancers", g.dancers, lf.dancers());
  tally.compare("wrist_grips", g.wrist_grips, lf.wristGrips);
  for (const [move, rails] of Object.entries<Record<string, Json>>(g.per_move)) {
    tally.compare(`de_alias_move ${move}`, rails.de_alias_move, attempt(() => lf.deAliasMove(move)));
    tally.compare(`aliases ${move}`, rails.aliases, attempt(() => lf.aliases(move)));
    tally.compare(`alias_filter ${move}`, rails.alias_filter, attempt(() => lf.aliasFilter(move)));
    tally.compare(`related_moves ${move}`, rails.related_moves, attempt(() => lf.relatedMoves(move)));
    tally.compare(`angles_for_move ${move}`, rails.angles_for_move, attempt(() => lf.anglesForMove(move)));
    tally.compare(`formal_parameters ${move}`, rails.formal_parameters, attempt(() => lf.formalParameters(move)));
    tally.compare(`slug ${move}`, rails.slug, slugifyMove(move));
  }
  for (const [degrees, rails] of Object.entries<Json[]>(g.degrees_to_words)) {
    const ours = [lf.degreesToWords(Number(degrees)), ...g.moves.map((m: string) => lf.degreesToWords(Number(degrees), m))];
    tally.compare(`degrees_to_words ${degrees}`, rails, ours);
  }
  for (const [heyLength, rails] of Object.entries<Json>(g.hey_length_meet_times)) {
    tally.compare(`hey_length_meet_times ${heyLength}`, rails, attempt(() => lf.heyLengthMeetTimes(heyLength)));
  }
  const dialects: Record<string, Dialect> = {};
  for (const [name, rails] of Object.entries<Record<string, Json>>(g.per_dialect)) {
    const dialect = (dialects[name] = rails.dialect as Dialect);
    tally.compare(`move_terms_and_substitutions ${name}`, rails.move_terms_and_substitutions, lf.moveTermsAndSubstitutions(dialect));
    tally.compare(`move_substitution ${name}`, rails.move_substitution, g.moves.map((m: string) => lf.moveSubstitution(m, dialect)));
  }

  for (const dance of dump.dances) {
    const figures: Figure[] = dance.figures;
    const at = `dance ${dance.id}`;
    tally.compare(`${at} aliases`, dance.aliases, attempt(() => danceAliases(figures)));
    tally.compare(`${at} beats`, dance.beats, figures.map((f) => attempt(() => lf.figureBeats(f))));
    tally.compare(`${at} good_beats`, dance.good_beats, figures.map((f) => attempt(() => lf.goodBeats(f))));
    for (const [name, dialect] of Object.entries(dialects)) {
      const rails = dance.per_dialect[name];
      const dialectForFigures = attempt(() => lf.dialectForFigures(dialect, figures)) as Dialect;
      tally.compare(`${at} ${name} dialect_for_figures`, rails.dialect_for_figures, dialectForFigures);
      tally.compare(`${at} ${name} html`, rails.html, figures.map((f) => attempt(() => lf.figureToHtml(f, dialectForFigures))));
      tally.compare(`${at} ${name} unsafe_text`, rails.unsafe_text, figures.map((f) => attempt(() => lf.figureToUnsafeText(f, dialect))));
      tally.compare(`${at} ${name} safe_text`, rails.safe_text, figures.map((f) => attempt(() => lf.figureToSafeText(f, dialect))));
      tally.compare(`${at} ${name} hook`, rails.hook, attempt(() => lf.stringInDialect(dance.hook, dialect)));
      tally.compare(`${at} ${name} preamble_markdown`, rails.preamble_markdown, attempt(() => lf.lingoLineWords(lf.stringInDialect(dance.preamble, dialect), dialect).toMarkdown()));
      tally.compare(`${at} ${name} notes_markdown`, rails.notes_markdown, attempt(() => lf.lingoLineWords(lf.stringInDialect(dance.notes, dialect), dialect).toMarkdown()));
      tally.compare(`${at} ${name} notes_lingo_html`, rails.notes_lingo_html, attempt(() => lf.lingoLineWords(dance.notes, dialect).toHtml()));
      tally.compare(`${at} ${name} translated_figures`, rails.translated_figures, figures.map((f) => attempt(() => figureTranslateTextIntoDialect(f, dialect))));
    }
  }

  const report = tally.report();
  console.log(JSON.stringify(report, null, 1));
  console.log(tally.mismatches.slice(0, 12).join("\n"));
  expect(report.mismatches).toBe(0);
});
