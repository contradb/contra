"use client";

import { type MouseEvent, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Glyphicon } from "@/components/icons";
import { useDismiss } from "@/components/use-dismiss";
import {
  type Dialect,
  type Figure,
  dialectForFigures,
  figureBeats,
  figureToHtml,
  labelForBeats,
  moveTermsAndSubstitutionsForSelectMenu,
  parameterLabel,
  parameters,
  sumBeats,
} from "@/libfigure";
import { ParameterChooser } from "./choosers";
import {
  type FigureEditorState,
  a1b2Classes,
  addFigure,
  beatsClasses,
  deleteFigureAt,
  duplicateFigureAt,
  initialFigureEditorState,
  moveFigure,
  moveLabel,
  removeSelectedFigure,
  rotateFigures,
  setMove,
  setNote,
  setParameter,
  toggleProgressionAt,
  toggleSelected,
} from "./figure-state";

type Action = { run: (state: FigureEditorState) => FigureEditorState };
const reducer = (state: FigureEditorState, { run }: Action) => run(state);

/**
 * The list of a dance's figures, each shown as words, with the open one
 * showing inputs for its move, parameters and note. What it holds goes to
 * the server as JSON in a hidden field named dance[figures_json].
 *
 * `dialect` is the user's, with `text_in_dialect` set: the figures' free text
 * arrives in the dialect and is shown as it is.
 */
export function FigureEditor({ figures: initialFigures, dialect }: { figures: Figure[]; dialect: Dialect }) {
  const [state, dispatch] = useReducer(reducer, initialFigures, initialFigureEditorState);
  const { figures, selected } = state;
  const act = (run: Action["run"]) => dispatch({ run });

  const figureDialect = useMemo(() => dialectForFigures(dialect, figures), [dialect, figures]);
  const moveChoices = useMemo(() => moveTermsAndSubstitutionsForSelectMenu(dialect), [dialect]);

  // After a figure is opened, put the cursor in its move menu.
  const moveSelect = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    if (selected !== null) moveSelect.current?.focus();
  }, [selected]);

  return (
    <div id="figures">
      <div className="actions figure-editor-actions">
        <label>Figures</label>
        <div className="btn-group btn-group-justified btn-group-lg" role="group">
          <div className="btn-group">
            <button
              type="button"
              className="btn btn-default add-figure"
              title="add a new figure"
              aria-label="add a new figure after the open one, or at the start if none is open"
              onClick={() => act(addFigure)}
            >
              <Glyphicon name="plus" /> Add
            </button>
          </div>
          <div className="btn-group">
            <button
              type="button"
              className="btn btn-default delete-figure"
              title="delete the open figure"
              aria-label="delete the open figure"
              disabled={selected === null}
              onClick={() => act(removeSelectedFigure)}
            >
              <Glyphicon name="remove" /> Remove
            </button>
          </div>
          <div className="btn-group">
            <button
              type="button"
              className="btn btn-default rotate-figures"
              title="rotate figures, putting the last one first and bumping the rest down"
              aria-label="rotate figures, putting the last one first and bumping the rest down"
              disabled={figures.length < 2}
              onClick={() => act(rotateFigures)}
            >
              <Glyphicon name="retweet" /> Rotate
            </button>
          </div>
        </div>
      </div>

      <table className="figures-edit">
        <tbody>
          {figures.map((figure, index) => (
            <FigureRows
              key={index}
              state={state}
              index={index}
              dialect={figureDialect}
              moveChoices={moveChoices}
              moveSelect={selected === index ? moveSelect : undefined}
              act={act}
            />
          ))}
        </tbody>
      </table>

      <input type="hidden" id="dance-figures-json" name="dance[figures_json]" value={JSON.stringify(figures)} readOnly />
    </div>
  );
}

type RowsProps = {
  state: FigureEditorState;
  index: number;
  dialect: Dialect;
  moveChoices: { term: string; substitution: string }[];
  moveSelect?: React.RefObject<HTMLSelectElement | null>;
  act: (run: Action["run"]) => void;
};

function FigureRows({ state, index, dialect, moveChoices, moveSelect, act }: RowsProps) {
  const { figures, selected } = state;
  const figure = figures[index];
  const isOpen = selected === index;
  return (
    <>
      <tr>
        <td className={`a1b2 ${a1b2Classes(state, index, true)}`}>{labelForBeats(sumBeats(figures, index))}&nbsp;</td>
        <td className={`beats-column ${beatsClasses(state, index, true)}`}>{figureBeats(figure)}</td>
        <td className="figure-edit-text-and-menu-dots">
          <FigureMenu state={state} index={index} act={act} />
          <a
            href="#"
            className="figure-view"
            id={`figure-${index}`}
            onClick={(event: MouseEvent) => {
              event.preventDefault();
              act((s) => toggleSelected(s, index));
            }}
            dangerouslySetInnerHTML={{ __html: figureToHtml(figure, dialect) }}
          />
        </td>
      </tr>
      {isOpen && (
        <tr>
          <td className={`a1b2 ${a1b2Classes(state, index, false)}`}>&nbsp;</td>
          <td className={`beats-column ${beatsClasses(state, index, false)}`} />
          <td>
            <label className="figure-edit-label">
              <span className="figure-edit-label-text">move</span>
              <div className="figure-value-setter-div">
                <select
                  id={`move-${index}`}
                  className="form-control"
                  ref={moveSelect}
                  value={figure.alias ?? ""}
                  onChange={(event) => act((s) => setMove(s, index, event.target.value))}
                >
                  {/* the menu lists the common moves twice, first and again in order */}
                  {moveChoices.map(({ term, substitution }, i) => (
                    <option key={i} value={term}>
                      {substitution}
                    </option>
                  ))}
                </select>
              </div>
            </label>
            {parameters(figure.move as string).map((parameter, i) => (
              <div key={`${figure.move}-${i}`}>
                <label className="figure-edit-label">
                  <span className="figure-edit-label-text">{parameterLabel(figure.move as string, i)}</span>
                  <div className="figure-value-setter-div">
                    <ParameterChooser
                      name={parameter.ui.name}
                      value={figure.parameter_values?.[i]}
                      onChange={(value) => act((s) => setParameter(s, index, i, value))}
                      move={figure.move as string}
                      dialect={dialect}
                      groupName={`figure-${index}-parameter-${i}`}
                    />
                  </div>
                </label>
              </div>
            ))}
            <div>
              <label className="figure-edit-label">
                <span className="figure-edit-label-text">note</span>
                <div className="figure-value-setter-div">
                  <input
                    type="text"
                    className="form-control"
                    value={figure.note ?? ""}
                    onChange={(event) => act((s) => setNote(s, index, event.target.value))}
                  />
                </div>
              </label>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

/** The ⋮ menu beside a figure. */
function FigureMenu({ state, index, act }: { state: FigureEditorState; index: number; act: RowsProps["act"] }) {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLSpanElement>(null);
  useDismiss(open, () => setOpen(false), wrapper);
  const item = (label: string, run: Action["run"]) => (
    <li key={label}>
      <a
        href="#"
        onClick={(event) => {
          event.preventDefault();
          setOpen(false);
          act(run);
        }}
      >
        {label}
      </a>
    </li>
  );
  return (
    <span className={`dropdown${open ? " open" : ""}`} style={{ float: "right" }} aria-label="menu" ref={wrapper}>
      <a
        href="#"
        role="button"
        className="dropdown-toggle"
        id={`figure-menu-${index}`}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={(event) => {
          event.preventDefault();
          setOpen(!open);
        }}
      >
        <span className="glyphicon glyphicon-option-vertical" />
      </a>
      <ul className="dropdown-menu dropdown-menu-right" aria-labelledby={`figure-menu-${index}`}>
        {item(`${state.figures[index].progression ? "Remove" : "Add"} ⁋rogression`, (s) => toggleProgressionAt(s, index))}
        {item("Duplicate", (s) => duplicateFigureAt(s, index))}
        <li role="separator" className="divider" />
        {item("Delete Figure", (s) => deleteFigureAt(s, index))}
        <li role="separator" className="divider" />
        {state.figures.map((_, to) =>
          to === index ? null : item(moveLabel(index, to), (s) => moveFigure(s, index, to)),
        )}
      </ul>
    </span>
  );
}
