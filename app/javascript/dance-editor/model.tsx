import "libfigure/libfigure" // registers every figure and alias for parameters()/alias()
import {
  alias,
  deAliasMove,
  newFigure,
  parameters,
} from "libfigure/define-figure"
import { set_if_unset } from "libfigure/util"
import { applyFigureChange } from "./figure-changes"

// The figure shape stored in dance[figures_json]. `alias` is a UI-only
// property: it remembers which alias of the canonical move the user picked so
// the move menu can show it. It is stripped again when the form is submitted
// (the server has always done the same in JSLibFigure.sanitize_json).
export type DanceFigure = {
  move?: string
  parameter_values: any[]
  note?: string
  progression?: number
  alias?: string
}

export type SerializedFigure = {
  move?: string
  parameter_values: any[]
  note?: string
  progression?: number
}

export type DancePublish = "all" | "sketchbook" | "off"

export type DanceEditorData = {
  figures: DanceFigure[]
  title: string
  choreographer_name: string
  start_type: string
  preamble: string
  notes: string
  hook: string
  publish: DancePublish
}

export type Dialect = {
  moves: Record<string, string>
  dancers: Record<string, string>
  text_in_dialect?: boolean
}

export type FormalParameter = {
  name: string
  value: any
  ui: { name: string }
}

export const FORMATION_CHOICES = [
  "improper",
  "Becket",
  "Becket ccw",
  "proper",
  "four face four",
  "square dance",
  "indecent",
  "triplet",
]

export function formalParameters(move: string): FormalParameter[] {
  return parameters(move) as FormalParameter[]
}

// Fill in defaults for parameters that a saved figure is missing. The old
// editor did this lazily via ng-init="set_if_unset(...)"; doing it up front
// keeps the beat math and the controls well-defined.
function prepareFigure(raw: DanceFigure): DanceFigure {
  const parameter_values = Array.isArray(raw.parameter_values)
    ? [...raw.parameter_values]
    : []
  if (raw.move) {
    formalParameters(raw.move).forEach((parameter, index) => {
      set_if_unset(parameter_values, index, parameter.value)
    })
  }
  const figure: DanceFigure = { ...raw, parameter_values }
  figure.alias = aliasFor(figure)
  return figure
}

export function aliasFor(figure: DanceFigure): string | undefined {
  if (!figure.move) return undefined
  return alias(figure) as string | undefined
}

export function createFigure(progression = false): DanceFigure {
  const figure = newFigure(progression) as DanceFigure
  return { ...figure, alias: aliasFor(figure) }
}

export function defaultFigures(): DanceFigure[] {
  return [
    createFigure(),
    createFigure(),
    createFigure(),
    createFigure(),
    createFigure(),
    createFigure(),
    createFigure(),
    createFigure(true),
  ]
}

export function initialFigures(
  saved: DanceFigure[] | undefined
): DanceFigure[] {
  if (!saved || saved.length === 0) return defaultFigures()
  return saved.map(prepareFigure)
}

export function serializeFigures(figures: DanceFigure[]): SerializedFigure[] {
  return figures.map((figure) => {
    const saved: SerializedFigure = {
      parameter_values: figure.parameter_values,
    }
    if (figure.move !== undefined) saved.move = figure.move
    if (figure.note !== undefined) saved.note = figure.note
    if (figure.progression) saved.progression = figure.progression
    return saved
  })
}

export function figuresJson(figures: DanceFigure[]): string {
  return JSON.stringify(serializeFigures(figures))
}

export function changeFigureMove(
  figure: DanceFigure,
  selectedAlias: string
): DanceFigure {
  const defaults = formalParameters(selectedAlias).map(
    (parameter) => parameter.value
  )
  return {
    ...figure,
    move: deAliasMove(selectedAlias) as string,
    alias: selectedAlias,
    parameter_values: defaults,
  }
}

// Mirrors the old userChangedParameter(): apply the move's props.change, then
// recompute the alias from the new parameter values.
export function changeFigureParameter(
  figure: DanceFigure,
  parameterIndex: number,
  value: any
): DanceFigure {
  const next: DanceFigure = {
    ...figure,
    parameter_values: [...figure.parameter_values],
  }
  next.parameter_values[parameterIndex] = value
  applyFigureChange(next, parameterIndex)
  next.alias = aliasFor(next)
  return next
}

export function changeFigureNote(
  figure: DanceFigure,
  note: string
): DanceFigure {
  return { ...figure, note }
}

export function duplicateFigure(figure: DanceFigure): DanceFigure {
  return { ...figure, parameter_values: [...figure.parameter_values] }
}

export type FigureMoveOption = {
  term: string
  substitution: string
}
