// Pure helpers for the dialect editor. Kept free of DOM and libfigure imports
// so they can be unit-tested; the component supplies the move/dancer term
// lists from libfigure.

export type ServerIdiom = {
  id: number
  term: string
  substitution: string
}

export type RowStatus =
  "saved" | "saving" | "unsaved" | "error-saving" | "error-deleting"

export type Row = {
  key: string
  term: string
  substitution: string
  /** The substitution last believed to be on the server; Escape reverts to it. */
  baseline: string
  id?: number
  status: RowStatus
}

export type RoleParams = {
  gentlespoon: string
  gentlespoons: string
  ladle: string
  ladles: string
}

export type RolePresetId =
  | "gents-ladies"
  | "larks-ravens"
  | "larks-robins"
  | "leads-follows"
  | "men-women"

export type RadioId = "gentlespoons-ladles" | RolePresetId

export type RolePreset = {
  id: RolePresetId
  label: string
  params: RoleParams
}

export const ROLE_PRESETS: RolePreset[] = [
  {
    id: "gents-ladies",
    label: "gents & ladies",
    params: {
      gentlespoon: "gent",
      gentlespoons: "gents",
      ladle: "lady",
      ladles: "ladies",
    },
  },
  {
    id: "larks-ravens",
    label: "larks & ravens",
    params: {
      gentlespoon: "lark",
      gentlespoons: "larks",
      ladle: "raven",
      ladles: "ravens",
    },
  },
  {
    id: "larks-robins",
    label: "larks & robins",
    params: {
      gentlespoon: "lark",
      gentlespoons: "larks",
      ladle: "robin",
      ladles: "robins",
    },
  },
  {
    id: "leads-follows",
    label: "leads & follows",
    params: {
      gentlespoon: "lead",
      gentlespoons: "leads",
      ladle: "follow",
      ladles: "follows",
    },
  },
  {
    id: "men-women",
    label: "men & women",
    params: {
      gentlespoon: "man",
      gentlespoons: "men",
      ladle: "woman",
      ladles: "women",
    },
  },
]

// Existence of any of these rows unlights "gentlespoons & ladles", even when
// its substitution happens to be the default. This mirrors checkRoleRadioButtons.
export const DEFAULT_RADIO_TERMS = [
  "gentlespoon",
  "gentlespoons",
  "first gentlespoon",
  "second gentlespoon",
  "ladle",
  "ladles",
  "first ladle",
  "second ladle",
]

// Same regexp as libfigure's slugifyTerm and Ruby's JSLibFigure.slugify_move.
export function slugifyTerm(term: string): string {
  return term
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/ /g, "-")
    .replace(/[^a-z0-9-]/g, "")
}

export function isBlankString(value: string): boolean {
  return value.replace(/\s/g, "").length === 0
}

export function roleMapForPreset(params: RoleParams): Record<string, string> {
  return {
    gentlespoon: params.gentlespoon,
    gentlespoons: params.gentlespoons,
    "first gentlespoon": `first ${params.gentlespoon}`,
    "second gentlespoon": `second ${params.gentlespoon}`,
    ladle: params.ladle,
    ladles: params.ladles,
    "first ladle": `first ${params.ladle}`,
    "second ladle": `second ${params.ladle}`,
  }
}

// Mirrors idiomEditorsMatchButtonSubstitution: every preset term that has a
// row must match it, and all eight terms must be present.
export function rowsMatchPreset(rows: Row[], preset: RolePreset): boolean {
  const substitutionForTerm = roleMapForPreset(preset.params)
  let matches = 0
  for (const [term, substitution] of Object.entries(substitutionForTerm)) {
    const row = rows.find((candidate) => candidate.term === term)
    if (!row) continue
    if (row.substitution !== substitution) return false
    matches++
  }
  return matches === Object.keys(substitutionForTerm).length
}

export type RoleRadioState = {
  gentlespoonsLadles: boolean
  presets: Record<RolePresetId, boolean>
}

export function roleRadioState(rows: Row[]): RoleRadioState {
  const terms = new Set(rows.map((row) => row.term))
  const presets = {} as Record<RolePresetId, boolean>
  ROLE_PRESETS.forEach((preset) => {
    presets[preset.id] = rowsMatchPreset(rows, preset)
  })
  return {
    gentlespoonsLadles: !DEFAULT_RADIO_TERMS.some((term) => terms.has(term)),
    presets,
  }
}

// What a radio looks like immediately after the user clicks it, before the
// server answers (native radios light up on click).
export function checkedRoleRadios(selectedId?: RadioId): RoleRadioState {
  const presets = {} as Record<RolePresetId, boolean>
  ROLE_PRESETS.forEach((preset) => {
    presets[preset.id] = preset.id === selectedId
  })
  return {
    gentlespoonsLadles: selectedId === "gentlespoons-ladles",
    presets,
  }
}

export type Dialect = {
  moves: Record<string, string>
  dancers: Record<string, string>
}

export function dialectFromRows(
  rows: Row[],
  moveTerms: readonly string[],
  dancerTerms: readonly string[]
): Dialect {
  const dialect: Dialect = { moves: {}, dancers: {} }
  rows.forEach((row) => {
    if (moveTerms.includes(row.term)) {
      dialect.moves[row.term] = row.substitution
    } else if (dancerTerms.includes(row.term)) {
      dialect.dancers[row.term] = row.substitution
    }
    // Terms the client does not recognise are ignored rather than crashing the
    // whole page the way the old scrapeNormalDialect did.
  })
  return dialect
}

// Port of libfigure's dialectOverloadedSubstitutions (which is not exported).
// Every known term is seeded as its own substitution, so a default term counts
// as overloaded when another term maps onto it.
export function overloadedSubstitutions(
  dialect: Dialect,
  moveTerms: readonly string[],
  dancerTerms: readonly string[]
): Map<string, string[]> {
  const substitutions = new Map<string, string[]>()
  const rememberAsItself = (term: string) => {
    substitutions.set(term, (substitutions.get(term) ?? []).concat([term]))
  }
  moveTerms.forEach(rememberAsItself)
  dancerTerms.forEach(rememberAsItself)

  const rememberTerm = (term: string, substitution: string) => {
    const terms = substitutions.get(substitution) ?? []
    if (!terms.includes(term)) terms.push(term)
    substitutions.set(substitution, terms)
  }
  ;[dialect.moves, dialect.dancers].forEach((hash) => {
    Object.keys(hash).forEach((term) => rememberTerm(term, hash[term]))
  })

  Array.from(substitutions.keys()).forEach((substitution) => {
    if ((substitutions.get(substitution) ?? []).length === 1) {
      substitutions.delete(substitution)
    }
  })
  return substitutions
}

export type OverloadedEntry = {
  term: string
  substitution: string
}

export function manyToOneEntries(
  dialect: Dialect,
  moveTerms: readonly string[],
  dancerTerms: readonly string[]
): OverloadedEntry[] {
  const entries: OverloadedEntry[] = []
  overloadedSubstitutions(dialect, moveTerms, dancerTerms).forEach(
    (terms, substitution) => {
      terms.forEach((term) => entries.push({ term, substitution }))
    }
  )
  return entries
}

export function gyreDisplay(rows: Row[]): string {
  const gyre = rows.find((row) => row.term === "gyre")
  const substitution = gyre?.substitution ?? ""
  return isBlankString(substitution) ? "gyre" : substitution
}

let newRowCounter = 0

export function rowFromServer(idiom: ServerIdiom): Row {
  // The old editor treats an empty substitution as the term itself.
  const baseline = idiom.substitution || idiom.term
  return {
    key: `server-${idiom.id}`,
    term: idiom.term,
    substitution: baseline,
    baseline,
    id: idiom.id,
    status: "saved",
  }
}

export function rowsFromServer(idioms: ServerIdiom[]): Row[] {
  return idioms.map(rowFromServer)
}

export function newRow(term: string): Row {
  newRowCounter += 1
  return {
    key: `new-${newRowCounter}`,
    term,
    substitution: term,
    baseline: term,
    status: "saved",
  }
}

export function statusAfterEdit(value: string, baseline: string): RowStatus {
  return value === baseline ? "saved" : "unsaved"
}
