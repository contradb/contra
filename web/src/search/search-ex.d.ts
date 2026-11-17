// Types for search-ex.js, the model behind the search editor: a tree of
// search expressions that converts to and from the filters the server reads.
import type { Filter } from "./filter"

export class SearchEx {
  static fromLisp(lisp: unknown[]): SearchEx
  static fromJson(json: string): SearchEx
  static default(): SearchEx
  copy(): SearchEx
  toLisp(): Filter
  isNumeric(): boolean
  get op(): string
  castTo(op: string): SearchEx
  subexpressions: SearchEx[]
  shallowCopy(props: Record<string, unknown>): SearchEx
  minSubexpressions: () => number
  maxSubexpressions: () => number
  minUsefulSubexpressions: () => number
  replace(from: SearchEx, to: SearchEx): SearchEx
  remove(target: SearchEx): SearchEx
  withAdditionalSubexpression(se?: SearchEx): SearchEx
  toJson(): string
}

export class FigureSearchEx extends SearchEx {
  get move(): string
  get parameters(): any[]
  get ellipsis(): boolean
}

export class CompareSearchEx extends SearchEx {
  comparison: "=" | "≠" | ">" | "<" | "≥" | "≤"
  comparisonOptions(): string[]
}

export class NumericSearchEx extends SearchEx {}

export class ConstantNumericEx extends NumericSearchEx {
  number: number
}
