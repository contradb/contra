// Types for libfigure's public surface. libfigure itself is plain JavaScript;
// add a declaration here when you start using another of its exports.

/** Renames for moves and dancers, e.g. { moves: { gyre: "darcy" }, dancers: {} } */
export type Dialect = {
  moves: Record<string, string>;
  dancers: Record<string, string>;
  /** set when free text (notes, hooks) has already been translated */
  text_in_dialect?: boolean;
};

/** One line of a dance, as stored in dances.figures_json */
export type Figure = {
  move?: string;
  parameter_values?: unknown[];
  note?: string;
  progression?: number;
};

export type ChooserName = `chooser_${string}`;
export type Chooser = { name: ChooserName };

export type FormalParameter = {
  name: string;
  ui: Chooser;
  value?: unknown;
};

/** A filter in the search language, e.g. ["figure", "swing", "partners", "*", 8] */
export type FigureFilter = unknown[];

export interface Words {
  toHtml(): string;
  toMarkdown(): string;
  toUnsafeText(): string;
  toSafeText(): string;
  flatten(format: number): string;
  peek(): string | null;
}

export const FLATTEN_FORMAT_MARKDOWN: number;
export const FLATTEN_FORMAT_HTML: number;
export const FLATTEN_FORMAT_UNSAFE_TEXT: number;
export const FLATTEN_FORMAT_SAFE_TEXT: number;

type Wordish = string | false | null | undefined | Words | Tag | readonly unknown[];
export function words(...parts: Wordish[]): Words;
export class Tag {
  constructor(tag: string, attrs: Record<string, string>, body: Wordish);
  flatten(format: number): string;
  peek(): string | null;
}
export function tag(tag: string, body: Wordish): Tag;
export const comma: readonly unknown[];
export function peek(thing: Wordish): string | null;
export function trimButLeaveNewlines(s: string): string;
/** Marks up dance terms in free text: <u> for terms in the dialect, <s> for terms it replaces. */
export function lingoLineWords(text: string, dialect: Dialect): Words;

export const defaultDialect: Dialect;
export const testDialect: Dialect;
export function copyDialect(dialect: Dialect): Dialect;
export function textInDialect(dialect: Dialect): boolean;
export function dialectIsOneToOne(dialect: Dialect): boolean;
export function dialectOverloadedSubstitutions(dialect: Dialect): Record<string, string[]>;
/** The dialect to show these figures in: numbers the neighbors and shadows if the dance needs it. */
export function dialectForFigures(dialect: Dialect, figures: Figure[]): Dialect;
export function stringInDialect(text: string, dialect: Dialect): string;
export function slugifyTerm(term: string): string;
export function heyLengthMeetTimes(heyLength: string): number;

export function chooser(name: ChooserName): Chooser;
export function dancerChooserNames(): ChooserName[];
export function dancerMenuForChooser(chooser: Chooser): string[];
export function dancerCategoryMenuForChooser(chooser: Chooser): string[];
export function dancers(): string[];
export const dancersCategoryHash: Record<string, string>;
export function dancerMenuLabel(dancerTerm: string, dialect: Dialect): string;
export function dancerSubstitution(dancerTerm: string, dialect: Dialect): string;

export function param(codeName: string): FormalParameter;
export function formalParamIsDancers(param: FormalParameter): boolean;
export const wristGrips: string[];

export function degreesToWords(degrees: number, move?: string): string;
export function anglesForMove(move: string): number[];

export function newFigure(progression?: number): Figure;
export function figureBeats(figure: Figure): number;
export function sumBeats(figures: Figure[], limit?: number): number;
export function goodBeats(figure: Figure): boolean;
export function figureToHtml(figure: Figure, dialect: Dialect): string;
export function figureToUnsafeText(figure: Figure, dialect: Dialect): string;
export function figureToSafeText(figure: Figure, dialect: Dialect): string;
export function labelForBeats(beats: number): string;

export function moves(): string[];
export function moveSubstitution(moveTerm: string, dialect: Dialect): string;
export function moveTermsAndSubstitutions(dialect: Dialect): { term: string; substitution: string }[];
export function moveTermsAndSubstitutionsForSelectMenu(dialect: Dialect): { term: string; substitution: string }[];
export function parameters(move: string): FormalParameter[];
export function formalParameters(move: string): FormalParameter[];
export function parameterLabel(move: string, index: number): string;
export function relatedMoves(move: string): string[];

/** The canonical move behind an alias: "see saw" -> "do si do" */
export function deAliasMove(move: string): string;
export function isAlias(move: string): boolean;
/** The most specific name for a figure: a left-shoulder do si do is a "see saw" */
export function alias(figure: Figure): string;
export function aliases(move: string): string[];
export function aliasFilter(moveAlias: string): FigureFilter;

export function heyLengthSubstitution(heyLength: string, dialect: Dialect): string;
export const heyLengthMenu: string[];
/** Do the beats of figures[index] add up, given where it falls in the dance? */
export function goodBeatsWithContext(figures: Figure[], index: number): boolean;
export function degreesToRotations(degrees: number): string;
export function degreesToPlaces(degrees: number): string;
export function libfigureObjectCopy<T extends object>(object: T): T;
/** The editor's figure: a figure plus the alias (e.g. "see saw") the menu shows for it. */
export type EditorFigure = Figure & { alias?: string };
/** Call after the user changes a parameter: some moves adjust other parameters in response. */
export function userChangedParameter(figure: EditorFigure, index: number): void;
/** Call after setting figure.alias from the move menu: resets the move and parameters. */
export function userChangedMove(figure: EditorFigure): void;
