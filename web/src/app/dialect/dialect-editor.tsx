"use client";

import { useState } from "react";
import { Glyphicon } from "@/components/icons";
import {
  type IdiomRecord,
  ROLE_PRESETS,
  checkedRolePreset,
  gyreSubstitutionToShow,
  overloadedSubstitutions,
  substitutionFieldId,
} from "@/lib/dialect-editor";
import { dancers, moves, slugifyTerm } from "@/libfigure";
import { deleteIdiom, restoreDefaultDialect, restoreRoles, saveIdiom, setGyre, setRoles, type DialectResult } from "./actions";
import { GyreDialog } from "./gyre-dialog";

/** One idiom's editor. `serverValue` is what the server last agreed to; `value` is what's in the text field. */
type Row = {
  key: number;
  id: number | null;
  term: string;
  value: string;
  serverValue: string;
  /** while talking to the server, or after that went wrong */
  busy: "saving" | "error saving" | "error deleting" | null;
};

type Message = { kind: "notice" | "alert"; text: string };

const RESTORE_WARNING =
  "You will delete your entire dialect, seeing dance terms in their unvarnished, spoon-themed glory. Are you sure?";

function StatusIcon({ row }: { row: Row }) {
  if (row.busy === "saving") return <Glyphicon name="time" label="saving" />;
  if (row.busy) return <Glyphicon name="exclamation-sign" label={row.busy} />;
  if (row.value !== row.serverValue) return <Glyphicon name="pencil" label="unsaved" />;
  return <Glyphicon name="ok" label="saved" />;
}

// React needs a key for each row, and a row's term or id can change under it.
let lastRowKey = 0;
const newRowKey = () => ++lastRowKey;

const rowOfIdiom = ({ id, term, substitution }: IdiomRecord): Row => ({
  key: newRowKey(),
  id,
  term,
  value: substitution,
  serverValue: substitution,
  busy: null,
});

export function DialectEditor({ initialIdioms }: { initialIdioms: IdiomRecord[] }) {
  const [rows, setRows] = useState<Row[]>(() => initialIdioms.map(rowOfIdiom));
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [gyreDialogOpen, setGyreDialogOpen] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);

  const changeRow = (key: number, change: Partial<Row>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...change } : row)));

  const rebuild = (idioms: IdiomRecord[]) => setRows(idioms.map(rowOfIdiom));

  // What the server knows. Unsaved edits don't move the radio buttons or the warning.
  const confirmed = rows.map((row) => ({ term: row.term, substitution: row.serverValue }));
  const checkedPreset = checkedRolePreset(confirmed);
  const overloaded = overloadedSubstitutions(confirmed);
  const termsInUse = new Set(rows.map((row) => row.term));

  async function change(request: Promise<DialectResult>, failure: string, success?: string) {
    setMessage(null);
    try {
      const result = await request;
      if (!result.ok) throw new Error("the server said no");
      rebuild(result.idioms);
      if (success) setMessage({ kind: "notice", text: success });
    } catch {
      setMessage({ kind: "alert", text: failure });
    }
  }

  async function save(row: Row) {
    const submitted = row.value;
    changeRow(row.key, { busy: "saving" });
    try {
      const result = await saveIdiom(row.id, row.term, submitted);
      if (!result.ok) throw new Error("the server said no");
      changeRow(row.key, { id: result.idiom.id, serverValue: submitted, busy: null });
    } catch {
      changeRow(row.key, { busy: "error saving" });
    }
  }

  async function remove(row: Row) {
    if (row.id === null) {
      setRows((current) => current.filter((r) => r.key !== row.key)); // never saved: just forget it
      return;
    }
    changeRow(row.key, { busy: "saving" });
    try {
      const result = await deleteIdiom(row.id);
      if (!result.ok) throw new Error("the server said no");
      setRows((current) => current.filter((r) => r.key !== row.key));
    } catch {
      changeRow(row.key, { busy: "error deleting" });
    }
  }

  function addNewIdiom(term: string) {
    if (!term || termsInUse.has(term)) return;
    setRows((current) => [...current, { key: newRowKey(), id: null, term, value: term, serverValue: term, busy: null }]);
  }

  const termMenu = (terms: string[], className: string, placeholder: string) => (
    <div className="form-inline">
      <select className={`${className} new-idiom form-control`} style={{ marginBottom: "1em" }} value="" onChange={(event) => addNewIdiom(event.target.value)}>
        <option value="">{placeholder}</option>
        {terms.map((term) => (
          <option key={term} value={term} disabled={termsInUse.has(term)}>
            {term}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="container">
      {message && (
        <p className={message.kind} role={message.kind === "alert" ? "alert" : "status"}>
          {message.text}
        </p>
      )}

      <section>
        <h2>Roles</h2>

        <div>
          <label>
            <input
              type="radio"
              name="roles"
              id="gentlespoons-ladles"
              className="dialect-express-role-radio"
              checked={checkedPreset === "gentlespoons-ladles"}
              onChange={() => change(restoreRoles(), "Bummer! Error setting role radio.")}
            />{" "}
            {"gentlespoons & ladles"}
          </label>
          <br />
          {ROLE_PRESETS.map(({ id, label, names }) => (
            <span key={id}>
              <label>
                <input
                  type="radio"
                  name="roles"
                  id={id}
                  className="dialect-express-role-radio"
                  checked={checkedPreset === id}
                  onChange={() => change(setRoles(names), "Bummer! Error setting role radio.")}
                />{" "}
                {label}
              </label>
              <br />
            </span>
          ))}
        </div>
      </section>

      <section>
        <h2>Face to Face Turn for Two</h2>

        <p>
          currently using: <span className="gyre-substitution-view">{gyreSubstitutionToShow(confirmed)}</span>
        </p>

        <button type="button" className="btn btn-default" onClick={() => setGyreDialogOpen(true)}>
          substitute...
        </button>
      </section>

      <section className="manyToOneWarningContainer">
        {overloaded.length > 0 && (
          <div className="panel panel-danger">
            <div className="panel-heading">
              <h1 className="panel-title">Slow Down, Velociraptor!</h1>
            </div>
            <div className="panel-body">
              <p>
                Your dialect maps multiple terms to the same substitution. If you type one of these substitutions, ContraDB won&apos;t know which term you meant.
                Additionally, you may see “duplicates” in your menus that aren&apos;t actually duplicates. If you pick the wrong one, users of other dialects will
                be told the wrong term.
              </p>
              <p>If you have a compelling reason to do this, reach out to us (see the &apos;help&apos; menu) so we can try to make things work for you. Otherwise, fix a few of:</p>
              <ul className="no-bullets">
                {overloaded.map(({ term, substitution }) => (
                  <li key={`${term} → ${substitution}`}>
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
          className={`btn btn-default dialect-advanced-toggle-button${showAdvanced ? " btn-primary" : ""}`}
          style={{ marginBottom: "1em" }}
          onClick={() => setShowAdvanced((shown) => !shown)}
        >
          show...
        </button>

        {showAdvanced && (
          <div className="dialect-advanced-content">
            <p>
              See{" "}
              <a href="https://www.youtube.com/watch?v=ENMyXnJurKc&t=0s" target="_blank" rel="noopener noreferrer">
                this video
              </a>{" "}
              for orientation.
            </p>

            {termMenu(moves(), "new-move-idiom", "substitute for a move")}
            {termMenu(dancers(), "new-dancers-idiom", "substitute for some dancers")}

            <table className="idioms-list">
              <tbody>
                {rows.map((row) => {
                  const slug = slugifyTerm(row.term);
                  const fieldId = substitutionFieldId(row.term);
                  return (
                    <tr key={row.key}>
                      <td className="text-right form-inline">
                        <label htmlFor={fieldId} className="control-label">
                          {row.term}
                        </label>
                      </td>
                      <td className="idiom-editor-td">
                        <form
                          className="form-inline idiom-form"
                          onSubmit={(event) => {
                            event.preventDefault();
                            save(row);
                          }}
                        >
                          <input type="hidden" className="idiom-term" value={row.term} readOnly />
                          <div className="form-group has-feedback">
                            <input
                              type="text"
                              className="idiom-substitution form-control"
                              id={fieldId}
                              value={row.value}
                              onChange={(event) => changeRow(row.key, { value: event.target.value, busy: null })}
                              onBlur={() => {
                                if (row.value !== row.serverValue) save(row);
                              }}
                              onKeyUp={(event) => {
                                if (event.key === "Escape") changeRow(row.key, { value: row.serverValue, busy: null });
                              }}
                            />
                            <span className="idiom-ajax-status form-control-feedback">
                              <StatusIcon row={row} />
                            </span>
                          </div>
                        </form>
                      </td>
                      <td className="idiom-delete-td">
                        <button type="button" id={`delete-${slug}`} className="btn btn-default delete-idiom" onClick={() => remove(row)}>
                          <Glyphicon name="remove" label="delete" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div style={{ marginTop: "3em" }}>
              <button
                type="button"
                className="btn btn-md btn-danger"
                onClick={() => {
                  if (window.confirm(RESTORE_WARNING)) {
                    change(restoreDefaultDialect(), "Bummer! Error restoring default dialect.", "Default dialect restored.");
                  }
                }}
              >
                <span>
                  <Glyphicon name="trash" /> Restore Default Dialect
                </span>
              </button>
            </div>
          </div>
        )}
      </section>

      {gyreDialogOpen && (
        <GyreDialog
          current={gyreSubstitutionToShow(confirmed)}
          onClose={() => setGyreDialogOpen(false)}
          onSave={(substitution) => {
            setGyreDialogOpen(false);
            change(setGyre(substitution), "Bummer! Error setting gyre from modal.");
          }}
        />
      )}
    </div>
  );
}
