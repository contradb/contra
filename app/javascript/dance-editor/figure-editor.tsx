import * as React from "react"
import { parameterLabel } from "libfigure/define-figure"
import { ParameterControl } from "./chooser"
import type { Dialect, DanceFigure, FigureMoveOption } from "./model"
import { formalParameters } from "./model"

type Props = {
  figure: DanceFigure
  index: number
  dialect: Dialect
  moveOptions: FigureMoveOption[]
  onChangeMove: (alias: string) => void
  onChangeParameter: (parameterIndex: number, value: any) => void
  onChangeNote: (note: string) => void
}

export function FigureEditor({
  figure,
  index,
  dialect,
  moveOptions,
  onChangeMove,
  onChangeParameter,
  onChangeNote,
}: Props) {
  return (
    <>
      <label className="figure-edit-label">
        <span className="figure-edit-label-text">move</span>
        <div className="figure-value-setter-div">
          <select
            id={`move-${index}`}
            className="form-control"
            value={figure.alias ?? figure.move ?? ""}
            onChange={(event) => onChangeMove(event.target.value)}
          >
            {moveOptions.map((option, optionIndex) => (
              <option key={`${option.term}-${optionIndex}`} value={option.term}>
                {option.substitution}
              </option>
            ))}
          </select>
        </div>
      </label>
      {formalParameters(figure.move ?? "").map((parameter, parameterIndex) => (
        <div key={parameterIndex}>
          <label className="figure-edit-label">
            <span className="figure-edit-label-text">
              {parameterLabel(figure.move, parameterIndex)}
            </span>
            <div className="figure-value-setter-div">
              <ParameterControl
                figure={figure}
                chooserName={parameter.ui.name}
                dialect={dialect}
                value={figure.parameter_values[parameterIndex]}
                onChange={(value) => onChangeParameter(parameterIndex, value)}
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
              onChange={(event) => onChangeNote(event.target.value)}
            />
          </div>
        </label>
      </div>
    </>
  )
}
