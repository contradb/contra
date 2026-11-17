// Runs a battery of searches against this app and the running Rails app,
// and compares the answers.
//
//   SEARCH=1 npm run parity -- search
//
// with Rails on RAILS_URL (default http://localhost:3000) and this app on
// NEXT_URL (default http://localhost:3001), both on the same database.
import { writeFileSync } from "node:fs";
import { expect, test } from "vitest";
import { moves } from "@/libfigure";

const RAILS = process.env.RAILS_URL ?? "http://localhost:3000";
const NEXT = process.env.NEXT_URL ?? "http://localhost:3001";
const enabled = Boolean(process.env.SEARCH);

type Search = { filter?: unknown; count?: number; offset?: number; sort_by?: string };

const figure = (...args: unknown[]) => ["figure", ...args];

function battery(): Search[] {
  const filters: unknown[] = [
    // every move, by name alone
    ...moves().map((move) => figure(move)),
    figure("*"),
    // parameters: dancers, booleans, angles, beats, text, hey lengths, half-or-full
    figure("swing", "partners", "*", "*"),
    figure("swing", "neighbors", "*", "*"),
    figure("swing", "shadows", "*", "*"),
    figure("swing", "*", "balance", 16),
    figure("swing", "*", "*", 8),
    figure("circle", "*", 360, "*"),
    figure("circle", true, 270, 8),
    figure("circle", false, "*", "*"),
    figure("chain", "ladles", "*", "*", "*"),
    figure("chain", "gentlespoons", "*", "*", "*"),
    figure("allemande", "*", true, 540, "*"),
    figure("allemande", "ladles", false, "*", "*"),
    figure("do si do", "*", "*", 360, "*"),
    figure("see saw"),
    figure("see saw", "neighbors", "*", "*", "*"),
    figure("hey", "*", "*", "*", "*", "*", "*", "*", "*", "*", "*"),
    figure("hey", "*", "*", "half", "*", "*", "*", "*", "*", "*", "*"),
    figure("hey", "*", "*", "full", "*", "*", "*", "*", "*", "*", "*"),
    figure("hey", "*", "*", "less than half", "*", "*", "*", "*", "*", "*", "*"),
    figure("hey", "*", "*", "between half and full", "*", "*", "*", "*", "*", "*", "*"),
    figure("custom", "", "*"),
    figure("custom", "swing", "*"),
    figure("custom", "slide left", "*"),
    figure("down the hall", "*", "*", "*", "*", "*"),
    figure("pull by dancers", "*", "*", "*", "*"),
    figure("pull by dancers", "*", "*", 0.5, "*"),
    figure("slide along set", "*", "*", "*"),
    figure("star", "*", "*", "*", "*", "*"),
    figure("star", true, 360, "wrist grip", "*"),
    figure("box the gnat", "*", true, "*", "*"),
    figure("form long waves"),
    figure("balance", "partners", "*"),
    figure("petronella", "*", "*"),
    // logic
    ["and", figure("chain"), figure("hey")],
    ["and"],
    ["or", figure("chain"), figure("hey")],
    ["or", figure("gyre"), figure("mad robin"), figure("poussette")],
    ["no", figure("swing")],
    ["no", ["or", figure("chain"), figure("hey")]],
    ["all", figure("*")],
    ["all", ["or", figure("swing"), figure("circle"), figure("chain"), figure("long lines"), figure("allemande")]],
    ["not", figure("swing")],
    ["&", figure("swing"), ["progression"]],
    ["&", figure("swing"), figure("chain")],
    ["then", figure("chain"), figure("hey")],
    ["then", figure("swing"), figure("circle"), figure("pass through")],
    ["then", figure("balance"), figure("swing")],
    ["then", ["or", figure("chain"), figure("right left through")], figure("star")],
    ["then"],
    ["then", figure("*"), figure("*"), figure("*"), figure("*"), figure("*"), figure("*"), figure("*"), figure("*"), figure("*")],
    ["if", figure("hey"), figure("chain")],
    ["if", figure("hey"), figure("chain"), figure("star")],
    ["progression"],
    ["progress-with", figure("slide along set")],
    ["progress-with", figure("pass through")],
    ["and", ["no", figure("progression")], figure("*")],
    // formations
    ["formation", "improper"],
    ["formation", "Becket *"],
    ["formation", "Becket cw"],
    ["formation", "Becket ccw"],
    ["formation", "proper"],
    ["formation", "everything else"],
    // text
    ["title", "the"],
    ["title", "REEL"],
    ["choreographer", "pearl"],
    ["user", "morse"],
    ["hook", "swing"],
    ["hook", "ladles"],
    ["publish", "all"],
    ["publish", "sketchbook"],
    ["publish", "off"],
    ["by-me"],
    ["my-tag", "verified"],
    // numbers
    ["compare", ["constant", 3], "<", ["count-matches", figure("swing")]],
    ["compare", ["count-matches", figure("*")], ">", ["constant", 12]],
    ["compare", ["count-matches", figure("*")], "≤", ["constant", "6"]],
    ["compare", ["count-matches", ["then", figure("swing"), figure("circle")]], "=", ["constant", 1]],
    ["compare", ["tag", "verified"], "≥", ["constant", 1]],
    ["compare", ["tag", "verified"], ">", ["constant", 2]],
    ["compare", ["tag", "verified"], "≠", ["constant", 0]],
    ["compare", ["tag", "no such tag"], "=", ["constant", 0]],
    // combinations like the ones people build
    ["and", ["formation", "Becket *"], ["no", figure("chain")], ["then", figure("swing"), figure("circle")]],
    ["and", ["compare", ["tag", "verified"], "≥", ["constant", 1]], figure("hey"), ["no", figure("swing", "neighbors", "*", "*")]],
    ["or", ["title", "zzz"], ["and", figure("Rory O'More"), figure("petronella")]],
  ];
  const searches: Search[] = filters.map((filter) => ({ filter, count: 30 }));
  // paging and sorting
  const sorts = ["", "titleA", "titleD", "choreographer_nameAtitleA", "hookDtitleA", "formationAtitleD", "user_nameDtitleA", "created_atA", "updated_atD", "publishAtitleA"];
  for (const sort_by of sorts) searches.push({ filter: figure("chain"), count: 25, offset: 50, sort_by });
  searches.push({}, { count: 3 }, { offset: 2470, count: 100 }, { filter: figure("hey"), offset: 100000 });
  return searches;
}

async function search(base: string, body: Search): Promise<unknown> {
  const response = await fetch(`${base}/api/v1/dances`, {
    method: "POST",
    headers: { "Content-type": "application/json" },
    body: JSON.stringify(body),
  });
  // Rails answers a search it can't make sense of with a 500, this app with a 400.
  if (!response.ok) return "error";
  const results = await response.json();
  // Dances that tie on the sort order come back in no particular order, so
  // for sorted searches compare what they were sorted by, not which they are.
  const columns = (body.sort_by ?? "").match(/[a-z_]+(?=[AD])/g);
  if (columns) results.dances = results.dances.map((dance: Record<string, unknown>) => columns.map((c) => dance[c]));
  return results;
}

test.skipIf(!enabled)("searches answer as the Rails app's do", async () => {
  const searches = battery();
  const mismatches: string[] = [];
  let matching = 0;
  for (const body of searches) {
    const [rails, next] = await Promise.all([search(RAILS, body), search(NEXT, body)]);
    const r = JSON.stringify(rails);
    const n = JSON.stringify(next);
    matching += (rails as { numberMatching?: number }).numberMatching ?? 0;
    if (r !== n) {
      let i = 0;
      while (i < r.length && r[i] === n[i]) i++;
      mismatches.push(`${JSON.stringify(body)}\n  rails: …${r.slice(Math.max(0, i - 80), i + 160)}\n  next:  …${n.slice(Math.max(0, i - 80), i + 160)}`);
    }
  }
  console.log(JSON.stringify({ searches: searches.length, dancesMatched: matching, mismatches: mismatches.length }));
  if (process.env.PARITY_REPORT) writeFileSync(process.env.PARITY_REPORT, mismatches.join("\n\n"));
  expect(mismatches.length).toBe(0);
}, 3_600_000);
