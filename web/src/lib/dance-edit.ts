// What it takes to turn a submitted dance form into a dance that can be
// saved. Pure functions, so they can be tested without a database.
import type { DancePublish } from "@/db/schema";
import { DANCE_PUBLISH } from "@/db/schema";
import { type Dialect, type Figure, DialectReverser, figureTranslateTextOutOfDialect } from "@/lib/dialect";

/** The dance form's fields, as the user sees them: text is in their dialect. */
export type DanceFormValues = {
  title: string;
  choreographerName: string;
  startType: string;
  preamble: string;
  /** JSON, an array of figures */
  figuresJson: string;
  notes: string;
  hook: string;
  publish: DancePublish;
};

export const HOOK_MAX_LENGTH = 50;

export const START_TYPE_SUGGESTIONS = [
  "improper",
  "Becket",
  "Becket ccw",
  "proper",
  "four face four",
  "square dance",
  "indecent",
  "triplet",
];

/** The form's fields out of what the browser submitted. */
export function danceFormValues(form: FormData): DanceFormValues {
  const text = (name: string) => String(form.get(`dance[${name}]`) ?? "");
  const publish = text("publish");
  return {
    title: text("title"),
    choreographerName: text("choreographer_name"),
    startType: text("start_type"),
    preamble: text("preamble"),
    figuresJson: text("figures_json"),
    notes: text("notes"),
    hook: text("hook"),
    publish: (DANCE_PUBLISH as readonly string[]).includes(publish) ? (publish as DancePublish) : "all",
  };
}

const isTerminal = (x: unknown): boolean =>
  x === null || ["boolean", "number", "string"].includes(typeof x);

const isPlainObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);

/**
 * Keep only what a figure may hold. The browser's editor adds bookkeeping
 * (such as the alias it shows in the move menu) that doesn't belong in the
 * database; anything else that isn't a figure is a bug or an attack, so it
 * throws.
 */
export function sanitizeFiguresJson(json: string): Figure[] {
  const parsed: unknown = JSON.parse(json);
  if (!Array.isArray(parsed)) throw new Error("figures_json was not an array");
  return parsed.map((figure) => {
    if (!isPlainObject(figure)) throw new Error("figures_json element is not a hash");
    const clean: Figure = {};
    const { parameter_values: parameterValues, move, note, progression } = figure;
    if (parameterValues !== undefined && parameterValues !== null) {
      if (!Array.isArray(parameterValues)) throw new Error("parameter_values is not an array");
      if (!parameterValues.every(isTerminal)) throw new Error("parameter_values holds something other than bool, number, null or string");
      clean.parameter_values = parameterValues;
    }
    if (move !== undefined && move !== null) {
      if (typeof move !== "string") throw new Error("move is not a string");
      clean.move = move;
    }
    if (note !== undefined && note !== null) {
      if (typeof note !== "string") throw new Error("note is not a string");
      clean.note = note;
    }
    if (progression !== undefined && progression !== null && progression !== false) {
      if (!Number.isInteger(progression)) throw new Error("progression is not an integer");
      clean.progression = progression as number;
    }
    return clean;
  });
}

/** The text fields translated out of the user's dialect, ready to store. */
export function canonicalDanceText(
  values: Pick<DanceFormValues, "preamble" | "notes" | "hook" | "figuresJson">,
  dialect: Dialect,
): { preamble: string; notes: string; hook: string; figuresJson: string } {
  const reverser = new DialectReverser(dialect);
  const figures = sanitizeFiguresJson(values.figuresJson).map((figure) =>
    figureTranslateTextOutOfDialect(figure, reverser),
  );
  return {
    preamble: reverser.reverse(values.preamble),
    notes: reverser.reverse(values.notes),
    hook: reverser.reverse(values.hook),
    figuresJson: JSON.stringify(figures),
  };
}

const characters = (s: string) => [...s].length;

function lengthError(label: string, s: string, min: number, max: number): string | null {
  const n = characters(s);
  if (n < min) return `${label} is too short (minimum is ${min} ${min === 1 ? "character" : "characters"})`;
  if (n > max) return `${label} is too long (maximum is ${max} characters)`;
  return null;
}

/** Why this dance can't be saved, in the words the Rails app used. */
export function danceErrors(values: Pick<DanceFormValues, "title" | "startType">): string[] {
  return [lengthError("Title", values.title, 3, 100), lengthError("Start type", values.startType, 1, 100)].filter(
    (error): error is string => error !== null,
  );
}

/**
 * Why a choreographer with this name can't be created. A dance names its
 * choreographer, and one the database doesn't know yet is created on the
 * spot, which is only allowed if the name is a proper one.
 */
export function newChoreographerErrors(name: string): string[] {
  const error = lengthError("Name", name, 4, 100);
  return error ? [`Choreographer ${error.charAt(0).toLowerCase()}${error.slice(1)}`] : [];
}
