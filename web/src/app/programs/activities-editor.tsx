"use client";

import { type DragEvent, useMemo, useRef, useState } from "react";
import { Glyphicon } from "@/components/icons";
import {
  type EditActivity,
  addRow,
  checkedCount,
  deleteChecked,
  deselectAll,
  moveCheckedDown,
  moveCheckedToBottom,
  moveCheckedToTop,
  moveCheckedUp,
  moveRow,
  selectAll,
} from "@/lib/activities";
import type { DanceChoice } from "@/lib/program-edit";
import { DanceAutocomplete } from "./dance-autocomplete";

export type InitialActivity = { text: string; danceId: number | null };

/** The rows of a program: pick a dance and/or write a note on each, tick rows to move or delete them, or drag them. */
export function ActivitiesEditor({ initial, choices }: { initial: InitialActivity[]; choices: DanceChoice[] }) {
  const nextKey = useRef(initial.length);
  const [rows, setRows] = useState<EditActivity[]>(() =>
    initial.map((row, key) => ({ key, text: row.text, danceId: row.danceId, checked: false })),
  );
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const choicesById = useMemo(() => new Map(choices.map((choice) => [choice.id, choice])), [choices]);

  const nothingTicked = checkedCount(rows) === 0;
  const change = (key: number, fields: Partial<EditActivity>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...fields } : row)));

  const deleteTicked = () => {
    const n = checkedCount(rows);
    if (window.confirm(`Delete ${n} ${n === 1 ? "row?" : "rows?"}`)) setRows(deleteChecked(rows));
  };

  const button = (title: string, icon: React.ReactNode, onClick: () => void, disabled = false) => (
    <button type="button" className="btn btn-default activity-editor-button" aria-label={title} title={title} disabled={disabled} onClick={onClick}>
      {icon}
    </button>
  );

  const endDrag = () => {
    setDragFrom(null);
    setDragOver(null);
  };
  const dragHandlers = (index: number) => ({
    draggable: true,
    onDragStart: (event: DragEvent) => {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", String(index)); // Firefox won't drag without
      setDragFrom(index);
    },
    onDragEnter: (event: DragEvent) => {
      event.preventDefault();
      setDragOver(index);
    },
    onDragOver: (event: DragEvent) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
    },
    onDragLeave: (event: DragEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragOver((now) => (now === index ? null : now));
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      if (dragFrom !== null) setRows(moveRow(rows, dragFrom, index));
      endDrag();
    },
    onDragEnd: endDrag,
  });

  return (
    <div className="contra-activities-edit">
      <div id="activities-div">
        <div className="container">
          <div className="row">
            <table className="activity-editor-table col-xs-12">
              <tbody>
                <tr>
                  <td>
                    <div className="btn-group-vertical activity-editor-button-single-stack" role="group">
                      {button("add row", <Glyphicon name="plus" />, () => setRows(addRow(rows, nextKey.current++)))}
                    </div>
                  </td>
                  <td>
                    <div className="btn-group-vertical activity-editor-button-single-stack" role="group">
                      {button("select all", <Glyphicon name="check" />, () => setRows(selectAll(rows)))}
                    </div>
                  </td>
                  <td rowSpan={2}>
                    <div className="btn-group-vertical activity-editor-button-double-stack" role="group">
                      {button("move up", <Glyphicon name="triangle-top" />, () => setRows(moveCheckedUp(rows, 1.5)), nothingTicked)}
                      {button("move down", <Glyphicon name="triangle-bottom" />, () => setRows(moveCheckedDown(rows, 1.5)), nothingTicked)}
                    </div>
                  </td>
                  <td rowSpan={2}>
                    <div className="btn-group-vertical activity-editor-button-double-stack" role="group">
                      {button(
                        "move to top",
                        <span className="glyphicon glyphicon-fast-backward contra-rotate-90" aria-hidden="true" />,
                        () => setRows(moveCheckedToTop(rows)),
                        nothingTicked,
                      )}
                      {button(
                        "move to bottom",
                        <span className="glyphicon glyphicon-fast-forward contra-rotate-90" aria-hidden="true" />,
                        () => setRows(moveCheckedToBottom(rows)),
                        nothingTicked,
                      )}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td>
                    <div className="btn-group-vertical activity-editor-button-single-stack" role="group">
                      {button("delete selected", <Glyphicon name="remove" />, deleteTicked, nothingTicked)}
                    </div>
                  </td>
                  <td>
                    <div className="btn-group-vertical activity-editor-button-single-stack" role="group">
                      {button("select none", <Glyphicon name="unchecked" />, () => setRows(deselectAll(rows)))}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="container">
          {rows.map((row, index) => {
            const classes = ["row", "activity-row", "contra-drop-conceivable"];
            if (row.checked) classes.push("activity-checked");
            if (dragFrom === index) classes.push("contra-drag-origin");
            else if (dragOver === index && dragFrom !== null) classes.push("contra-drop-enthusiastic");
            return (
              <div key={row.key} className={classes.join(" ")} id={`activity-row-${index}`} {...dragHandlers(index)}>
                <div className="col-xs-3">
                  <label>
                    <input
                      type="checkbox"
                      id={`activivty-${index}-selected`}
                      aria-label="select"
                      title="select"
                      checked={row.checked}
                      onChange={(event) => change(row.key, { checked: event.target.checked })}
                    />
                    &nbsp;{index + 1}.
                  </label>
                </div>
                <DanceAutocomplete
                  id={`activivty-${index}-dance`}
                  choices={choices}
                  choicesById={choicesById}
                  danceId={row.danceId}
                  onChange={(danceId) => change(row.key, { danceId })}
                />
                <input
                  type="text"
                  id={`activivty-${index}-text`}
                  name={`program[activities_attributes][${index}][text]`}
                  className="col-xs-3"
                  placeholder="Note"
                  aria-label="additional text"
                  title="additional text"
                  value={row.text}
                  onChange={(event) => change(row.key, { text: event.target.value })}
                />
                <input
                  type="hidden"
                  id={`activivty-${index}-dance_id`}
                  name={`program[activities_attributes][${index}][dance_id]`}
                  value={row.danceId ?? ""}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
