import * as React from "react"

// libfigure.js first: it initialises the libfigure modules in a safe order, so
// importing chooser directly from a cold start cannot hit their circular imports.
import LibFigure from "../libfigure/libfigure"
import { dancers } from "../libfigure/chooser"
import { fetchJson, postForm } from "../ui/csrf"
import {
  ROLE_PRESETS,
  checkedRoleRadios,
  dialectFromRows,
  manyToOneEntries,
  gyreDisplay,
  newRow,
  roleRadioState,
  rowsFromServer,
  slugifyTerm,
  statusAfterEdit,
  type Dialect,
  type OverloadedEntry,
  type RadioId,
  type RolePreset,
  type RoleRadioState,
  type Row,
  type RowStatus,
  type ServerIdiom,
} from "./logic"

const MOVE_TERMS: string[] = LibFigure.moves() as string[]
const DANCER_TERMS: string[] = dancers() as string[]

const RESTORE_CONFIRM =
  "You will delete your entire dialect, seeing dance terms in their unvarnished, spoon-themed glory. Are you sure?"

const STATUS_GLYPH: Record<RowStatus, { className: string; label: string }> = {
  saved: { className: "glyphicon-ok", label: "saved" },
  saving: { className: "glyphicon-time", label: "saving" },
  unsaved: { className: "glyphicon-pencil", label: "unsaved" },
  "error-saving": {
    className: "glyphicon-exclamation-sign",
    label: "error saving",
  },
  "error-deleting": {
    className: "glyphicon-exclamation-sign",
    label: "error deleting",
  },
}

type ViewState = {
  radios: RoleRadioState
  warning: OverloadedEntry[]
  gyre: string
}

function computeView(rows: Row[]): ViewState {
  const dialect: Dialect = dialectFromRows(rows, MOVE_TERMS, DANCER_TERMS)
  return {
    radios: roleRadioState(rows),
    warning: manyToOneEntries(dialect, MOVE_TERMS, DANCER_TERMS),
    gyre: gyreDisplay(rows),
  }
}

function setPageMessage(selector: ".notice" | ".alert", text: string) {
  const element = document.querySelector(selector)
  if (element) element.textContent = text
}

function urlEncodedForm(data: Record<string, string>): {
  body: string
  headers: Record<string, string>
} {
  const body = new URLSearchParams()
  Object.entries(data).forEach(([key, value]) => body.append(key, value))
  return {
    body: body.toString(),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  }
}

async function submitIdiom(
  id: number | undefined,
  term: string,
  substitution: string
): Promise<ServerIdiom> {
  const form = urlEncodedForm({
    "idiom_idiom[term]": term,
    "idiom_idiom[substitution]": substitution,
  })
  return fetchJson<ServerIdiom>(id ? `/idioms/${id}` : "/idioms", {
    method: id ? "PUT" : "POST",
    ...form,
  })
}

type IdiomRowProps = {
  row: Row
  onChange: (row: Row, value: string) => void
  onBlur: (row: Row) => void
  onKeyDown: (row: Row, event: React.KeyboardEvent<HTMLInputElement>) => void
  onSubmit: (row: Row) => void
  onDelete: (row: Row) => void
}

function IdiomRow({
  row,
  onChange,
  onBlur,
  onKeyDown,
  onSubmit,
  onDelete,
}: IdiomRowProps) {
  const slug = slugifyTerm(row.term)
  const substitutionId = `${slug}-substitution`
  const glyph = STATUS_GLYPH[row.status]

  return (
    <tr>
      <td className="text-right form-inline">
        <label htmlFor={substitutionId} className="control-label">
          {row.term}
        </label>
      </td>
      <td className="idiom-editor-td">
        <form
          acceptCharset="UTF-8"
          className="form-inline idiom-form"
          data-idiom-id={row.id}
          onSubmit={(event) => {
            event.preventDefault()
            onSubmit(row)
          }}
        >
          <input name="utf8" value="✓" type="hidden" readOnly />
          <input
            name="idiom_idiom[term]"
            value={row.term}
            type="hidden"
            className="idiom-term"
            readOnly
          />
          <div className="form-group has-feedback">
            <input
              name="idiom_idiom[substitution]"
              type="text"
              className="idiom-substitution form-control"
              id={substitutionId}
              value={row.substitution}
              onChange={(event) => onChange(row, event.target.value)}
              onBlur={() => onBlur(row)}
              onKeyDown={(event) => onKeyDown(row, event)}
            />
            <span className="idiom-ajax-status form-control-feedback">
              <span
                className={`glyphicon ${glyph.className}`}
                aria-label={glyph.label}
              ></span>
            </span>
          </div>
        </form>
      </td>
      <td className="idiom-delete-td">
        <form>
          <button
            type="button"
            id={`delete-${slug}`}
            className="btn btn-default delete-idiom"
            onClick={() => onDelete(row)}
          >
            <span
              className="glyphicon glyphicon-remove"
              aria-label="delete"
            ></span>
          </button>
        </form>
      </td>
    </tr>
  )
}

type DialectEditorProps = {
  initialIdioms: ServerIdiom[]
}

export default function DialectEditor({ initialIdioms }: DialectEditorProps) {
  const [rows, setRows] = React.useState<Row[]>(() =>
    rowsFromServer(initialIdioms)
  )
  const [view, setView] = React.useState<ViewState>(() => computeView(rows))
  const rowsRef = React.useRef<Row[]>(rows)
  const [advanced, setAdvanced] = React.useState(false)
  const [modalOpen, setModalOpen] = React.useState(false)
  const [gyreInput, setGyreInput] = React.useState("")

  const commitRows = (next: Row[]) => {
    rowsRef.current = next
    setRows(next)
  }

  const adjust = (next: Row[]) => {
    setView(computeView(next))
  }

  const patchRow = (key: string, patch: Partial<Row>): Row[] => {
    const next = rowsRef.current.map((row) =>
      row.key === key ? { ...row, ...patch } : row
    )
    commitRows(next)
    return next
  }

  const saveRow = async (row: Row) => {
    const submitted = row.substitution
    // The old editor made the current value the presumed server value before
    // the request, and only showed an error status if the request failed.
    patchRow(row.key, { baseline: submitted, status: "saving" })
    try {
      const idiom = await submitIdiom(row.id, row.term, submitted)
      patchRow(row.key, {
        id: idiom.id,
        baseline: submitted,
        status: "saved",
      })
      adjust(rowsRef.current)
    } catch {
      patchRow(row.key, { status: "error-saving" })
    }
  }

  const deleteRow = async (row: Row) => {
    if (!row.id) {
      // Local-only row; nothing to tell the server.
      const next = rowsRef.current.filter(
        (candidate) => candidate.key !== row.key
      )
      commitRows(next)
      adjust(next)
      return
    }
    patchRow(row.key, { status: "saving" })
    try {
      await fetchJson<null>(`/idioms/${row.id}`, { method: "DELETE" })
      const next = rowsRef.current.filter(
        (candidate) => candidate.key !== row.key
      )
      commitRows(next)
      adjust(next)
    } catch {
      patchRow(row.key, { status: "error-deleting" })
    }
  }

  const addIdiom = (term: string) => {
    if (!term) return
    // No adjust() here: the old page left the radios and warning alone until
    // the new row was saved or deleted.
    commitRows([...rowsRef.current, newRow(term)])
  }

  const changeSubstitution = (row: Row, value: string) => {
    patchRow(row.key, {
      substitution: value,
      status: statusAfterEdit(value, row.baseline),
    })
  }

  const blurSubstitution = (row: Row) => {
    const current = rowsRef.current.find(
      (candidate) => candidate.key === row.key
    )
    if (current && current.substitution !== current.baseline) {
      void saveRow(current)
    }
  }

  const keyDownSubstitution = (
    row: Row,
    event: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (event.key !== "Escape") return
    const current = rowsRef.current.find(
      (candidate) => candidate.key === row.key
    )
    if (!current) return
    patchRow(row.key, {
      substitution: current.baseline,
      status: "saved",
    })
  }

  const selectRole = async (preset?: RolePreset) => {
    const id: RadioId = preset ? preset.id : "gentlespoons-ladles"
    setView((previous) => ({ ...previous, radios: checkedRoleRadios(id) }))
    try {
      const idioms = preset
        ? await postForm<ServerIdiom[]>("/dialect/roles", preset.params)
        : await postForm<ServerIdiom[]>("/dialect/roles_restore_defaults", {})
      const next = rowsFromServer(idioms)
      commitRows(next)
      adjust(next)
    } catch {
      setPageMessage(".alert", "Bummer! Error setting role radio.")
    }
  }

  const saveGyre = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    setModalOpen(false)
    try {
      const idioms = await postForm<ServerIdiom[]>("/dialect/gyre", {
        term: "gyre",
        substitution: gyreInput,
      })
      const next = rowsFromServer(idioms)
      commitRows(next)
      adjust(next)
    } catch {
      setPageMessage(".alert", "Bummer! Error setting gyre from modal.")
    }
  }

  const restoreDefaults = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    if (!window.confirm(RESTORE_CONFIRM)) return
    try {
      await postForm<null>("/dialect/restore_defaults", {})
      commitRows([])
      adjust([])
      setPageMessage(".notice", "Default dialect restored.")
    } catch {
      setPageMessage(".alert", "Bummer! Error restoring default dialect.")
    }
  }

  React.useEffect(() => {
    if (!modalOpen) return
    document.body.classList.add("modal-open")
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      event.stopPropagation()
      setModalOpen(false)
    }
    // Capture phase, so bootstrap-compat's document-level Escape handler does
    // not also run against the modal we are rendering.
    document.addEventListener("keydown", handleEscape, true)
    return () => {
      document.removeEventListener("keydown", handleEscape, true)
      document.body.classList.remove("modal-open")
    }
  }, [modalOpen])

  const disabledTerms = React.useMemo(
    () => new Set(rows.map((row) => row.term)),
    [rows]
  )

  return (
    <>
      <div className="container">
        <section>
          <h2>Roles</h2>

          <div>
            <label>
              <input
                type="radio"
                name="roles"
                id="gentlespoons-ladles"
                data-remote="true"
                className="dialect-express-role-radio"
                data-url="/dialect/roles_restore_defaults"
                data-method="post"
                checked={view.radios.gentlespoonsLadles}
                onChange={() => void selectRole()}
              />
              gentlespoons &amp; ladles
            </label>
            <br />
            {ROLE_PRESETS.map((preset) => (
              <React.Fragment key={preset.id}>
                <label>
                  <input
                    type="radio"
                    name="roles"
                    id={preset.id}
                    data-remote="true"
                    className="dialect-express-role-radio"
                    data-url="/dialect/roles"
                    data-params={Object.entries(preset.params)
                      .map(([key, value]) => `${key}=${value}`)
                      .join("&")}
                    data-method="post"
                    checked={view.radios.presets[preset.id]}
                    onChange={() => void selectRole(preset)}
                  />
                  {preset.label}
                </label>
                <br />
              </React.Fragment>
            ))}
          </div>
        </section>

        <section>
          <h2>Face to Face Turn for Two</h2>

          <p>
            currently using:{" "}
            <span className="gyre-substitution-view">{view.gyre}</span>
          </p>

          <button
            type="button"
            className="btn btn-default"
            data-toggle="modal"
            data-target="#dialect-gyre-modal"
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              setModalOpen(true)
            }}
          >
            substitute...
          </button>
        </section>

        <section className="manyToOneWarningContainer">
          {view.warning.length > 0 && (
            <div className="panel panel-danger">
              <div className="panel-heading">
                <h1 className="panel-title">Slow Down, Velociraptor!</h1>
              </div>
              <div className="panel-body">
                <p>
                  Your dialect maps multiple terms to the same substitution. If
                  you type one of these substitutions, ContraDB won't know which
                  term you meant. Additionally, you may see “duplicates” in your
                  menus that aren't actually duplicates. If you pick the wrong
                  one, users of other dialects will be told the wrong term.
                </p>
                <p>
                  If you have a compelling reason to do this, reach out to us
                  (see the 'help' menu) so we can try to make things work for
                  you. Otherwise, fix a few of:
                </p>
                <ul className="no-bullets">
                  {view.warning.map(({ term, substitution }) => (
                    <li key={`${term}-${substitution}`}>
                      {term} → {substitution}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>

        <section>
          <h2>Advanced</h2>

          <button
            type="button"
            className={`btn btn-default dialect-advanced-toggle-button${
              advanced ? " btn-primary" : ""
            }`}
            style={{ marginBottom: "1em" }}
            onClick={() => setAdvanced((shown) => !shown)}
          >
            show...
          </button>

          <div
            className="dialect-advanced-content"
            style={{ display: advanced ? undefined : "none" }}
          >
            <p>
              See{" "}
              <a
                href="https://www.youtube.com/watch?v=ENMyXnJurKc&t=0s"
                target="_"
              >
                this video
              </a>{" "}
              for orientation.
            </p>

            <div className="form-inline">
              <select
                className="new-move-idiom new-idiom form-control"
                style={{ marginBottom: "1em" }}
                value=""
                onChange={(event) => addIdiom(event.target.value)}
              >
                <option value="">substitute for a move</option>
                {MOVE_TERMS.map((term) => (
                  <option
                    key={term}
                    value={term}
                    disabled={disabledTerms.has(term)}
                  >
                    {term}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-inline">
              <select
                className="new-dancers-idiom new-idiom form-control"
                style={{ marginBottom: "1em" }}
                value=""
                onChange={(event) => addIdiom(event.target.value)}
              >
                <option value="">substitute for some dancers</option>
                {DANCER_TERMS.map((term) => (
                  <option
                    key={term}
                    value={term}
                    disabled={disabledTerms.has(term)}
                  >
                    {term}
                  </option>
                ))}
              </select>
            </div>

            <table className="idioms-list">
              <tbody>
                {rows.map((row) => (
                  <IdiomRow
                    key={row.key}
                    row={row}
                    onChange={changeSubstitution}
                    onBlur={blurSubstitution}
                    onKeyDown={keyDownSubstitution}
                    onSubmit={(current) => void saveRow(current)}
                    onDelete={(current) => void deleteRow(current)}
                  />
                ))}
              </tbody>
            </table>

            <div style={{ marginTop: "3em" }}>
              <form
                className="restore-default-dialect-form"
                onSubmit={(event) => void restoreDefaults(event)}
              >
                <button
                  type="submit"
                  className="btn btn-md btn-danger"
                  data-confirm={RESTORE_CONFIRM}
                >
                  <span>
                    <span
                      className="glyphicon glyphicon-trash"
                      aria-label="delete"
                      data-toggle="tooltip"
                      data-placement="left"
                      title="delete"
                    ></span>{" "}
                    Restore Default Dialect
                  </span>
                </button>
              </form>
            </div>
          </div>
        </section>
      </div>

      {modalOpen && (
        <div
          className="modal-backdrop fade in"
          onClick={() => setModalOpen(false)}
        ></div>
      )}

      <div
        className={`modal fade${modalOpen ? " in" : ""}`}
        id="dialect-gyre-modal"
        tabIndex={-1}
        role="dialog"
        aria-labelledby="new-idiom-label"
        style={{ display: modalOpen ? "block" : "none" }}
      >
        <div className="modal-dialog" role="document">
          <div className="modal-content">
            <form
              action="/dialect/gyre"
              id="dialect-gyre-modal-form"
              method="post"
              onSubmit={(event) => void saveGyre(event)}
            >
              <div className="modal-header">
                <button
                  type="button"
                  className="close"
                  data-dismiss="modal"
                  aria-label="Close"
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    setModalOpen(false)
                  }}
                >
                  <span aria-hidden="true">&times;</span>
                </button>
                <h4 className="modal-title" id="new-idiom-label">
                  Substitute for ‘
                  <span className="gyre-substitution-view">{view.gyre}</span>’
                </h4>
              </div>
              <div className="modal-body">
                <label htmlFor="substitution">Substitution</label>
                <br />
                <input
                  type="hidden"
                  name="term"
                  className="modal-term"
                  value="gyre"
                  readOnly
                />
                <input
                  type="text"
                  name="substitution"
                  className="form-control margin-bottom-20"
                  id="gyre-dialog-substitution"
                  placeholder="turn by the %S shoulder"
                  value={gyreInput}
                  onChange={(event) => setGyreInput(event.target.value)}
                />
                <div className="understated">
                  <p className="margin-bottom-20">
                    If you need the direction to show up anywhere but after the
                    move name, use '%S' to show where. For example{" "}
                    <span className="gyre-visible-when-cellphone">
                      "%S shoulder round" becomes "left shoulder round" or
                      "right shoulder round". Just "gyre" becomes "gyre left" or
                      "gyre".
                    </span>
                  </p>
                  <table className="gyre-example-table gyre-invisible-when-cellphone">
                    <tbody>
                      <tr>
                        <td>%S shoulder round</td>
                        <td>→</td>
                        <td>left shoulder round</td>
                        <td>|</td>
                        <td>right shoulder round</td>
                      </tr>
                      <tr>
                        <td>gyre</td>
                        <td>→</td>
                        <td>gyre left</td>
                        <td>|</td>
                        <td>gyre</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-default"
                  data-dismiss="modal"
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    setModalOpen(false)
                  }}
                >
                  Close
                </button>
                <input
                  type="submit"
                  name="commit"
                  value="Save"
                  className="btn btn-success"
                />
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  )
}
