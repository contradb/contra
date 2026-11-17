// What it takes to turn a submitted program form into a program that can be
// saved, and the dance menu the editor picks from. Pure, so testable.
import { isRecordId } from "./ids";

export type ProgramFormValues = {
  title: string;
  /** in the order submitted; a row with neither dance nor text has been dropped */
  activities: { text: string; danceId: number | null }[];
};

const ACTIVITY_FIELD = /^program\[activities_attributes\]\[(\d+)\]\[(text|dance_id)\]$/;

/** The form's fields, from what the browser submitted. */
export function programFormValues(form: FormData): ProgramFormValues {
  const rows = new Map<number, { text: string; danceId: number | null }>();
  for (const [name, value] of form.entries()) {
    const match = ACTIVITY_FIELD.exec(name);
    if (!match || typeof value !== "string") continue;
    const index = Number(match[1]);
    const row = rows.get(index) ?? { text: "", danceId: null };
    if (match[2] === "text") row.text = value;
    else row.danceId = isRecordId(value) ? Number(value) : null;
    rows.set(index, row);
  }
  const activities = [...rows.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, row]) => row)
    // Rails kept the blank rows the editor starts with; they only clutter
    .filter((row) => row.danceId !== null || row.text.trim() !== "");
  return { title: String(form.get("program[title]") ?? ""), activities };
}

/** Why this title can't be saved, in the words the Rails app used. */
export function programTitleErrors(title: string): string[] {
  const length = [...title].length;
  if (length < 4) return ["Title is too short (minimum is 4 characters)"];
  if (length > 100) return ["Title is too long (maximum is 100 characters)"];
  return [];
}

export type DanceChoice = { id: number; title: string; choreographer: string; displayText: string };

/**
 * The dances to pick from, each labelled "title by choreographer". Two dances
 * that would read the same get their ids added, so they can be told apart.
 */
export function danceChoices(dances: { id: number; title: string; choreographer: string }[]): DanceChoice[] {
  const seen = new Set<string>();
  return dances.map((dance) => {
    let displayText = `${dance.title} by ${dance.choreographer}`;
    while (seen.has(displayText)) displayText += ` (#${dance.id})`;
    seen.add(displayText);
    return { ...dance, displayText };
  });
}

/** The dances whose labels contain what the user typed (at least two characters), best first. */
export function matchingDances(choices: DanceChoice[], typed: string, limit = 25): DanceChoice[] {
  const needle = typed.trim().toLowerCase();
  if (needle.length < 2) return [];
  return choices.filter((choice) => choice.displayText.toLowerCase().includes(needle)).slice(0, limit);
}
