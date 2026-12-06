import * as React from "react"
import { figureBeats, figureToHtml, sumBeats } from "libfigure/define-figure"
import { labelForBeats } from "libfigure/dance"
import { dialectForFigures } from "libfigure/util"
import { FigureEditor } from "./figure-editor"
import {
  classesForFigureA1B2,
  classesForFigureBeats,
  menuMoveLabel,
} from "./figure-layout"
import type { Dialect, DanceFigure, FigureMoveOption } from "./model"

type Props = {
  figures: DanceFigure[]
  editIndex: number | null
  dialect: Dialect
  moveOptions: FigureMoveOption[]
  onChangeMove: (index: number, alias: string) => void
  onChangeParameter: (index: number, parameterIndex: number, value: any) => void
  onChangeNote: (index: number, note: string) => void
  onToggleProgression: (index: number) => void
  onDuplicate: (index: number) => void
  onDelete: (index: number) => void
  onMove: (from: number, to: number) => void
  onSelectFigure: (index: number) => void
}

function closeMenu(event: React.MouseEvent<HTMLAnchorElement>) {
  const dropdown = event.currentTarget.closest(".dropdown")
  dropdown?.classList.remove("open")
  dropdown
    ?.querySelector("[data-toggle='dropdown']")
    ?.setAttribute("aria-expanded", "false")
}

function FigureMenu({
  figure,
  index,
  figures,
  onToggleProgression,
  onDuplicate,
  onDelete,
  onMove,
}: {
  figure: DanceFigure
  index: number
  figures: DanceFigure[]
  onToggleProgression: (index: number) => void
  onDuplicate: (index: number) => void
  onDelete: (index: number) => void
  onMove: (from: number, to: number) => void
}) {
  const run = (
    event: React.MouseEvent<HTMLAnchorElement>,
    action: () => void
  ) => {
    event.preventDefault()
    closeMenu(event)
    action()
  }

  return (
    <span className="dropdown" style={{ float: "right" }} aria-label="menu">
      <a
        href="#"
        role="button"
        className="dropdown-toggle"
        id={`figure-menu-${index}`}
        data-toggle="dropdown"
        aria-haspopup="true"
        aria-expanded="true"
      >
        <span className="glyphicon glyphicon-option-vertical"></span>
      </a>
      <ul
        className="dropdown-menu dropdown-menu-right"
        aria-labelledby={`figure-menu-${index}`}
      >
        <li>
          <a
            href="#"
            onClick={(event) => run(event, () => onToggleProgression(index))}
          >
            {figure.progression ? "Remove" : "Add"} ⁋rogression
          </a>
        </li>
        <li>
          <a href="#" onClick={(event) => run(event, () => onDuplicate(index))}>
            Duplicate
          </a>
        </li>
        <li role="separator" className="divider"></li>
        <li>
          <a href="#" onClick={(event) => run(event, () => onDelete(index))}>
            Delete Figure
          </a>
        </li>
        <li role="separator" className="divider"></li>
        {figures.map((_other, to) =>
          to === index ? null : (
            <li key={`move-${to}`}>
              <a
                href="#"
                onClick={(event) => run(event, () => onMove(index, to))}
              >
                {menuMoveLabel(index, to)}
              </a>
            </li>
          )
        )}
      </ul>
    </span>
  )
}

export function FigureTable({
  figures,
  editIndex,
  dialect,
  moveOptions,
  onChangeMove,
  onChangeParameter,
  onChangeNote,
  onToggleProgression,
  onDuplicate,
  onDelete,
  onMove,
  onSelectFigure,
}: Props) {
  const openIndices = editIndex === null ? [] : [editIndex]
  const figureDialect = dialectForFigures(dialect, figures) as Dialect
  const htmls = figures.map((figure) => figureToHtml(figure, figureDialect))

  return (
    <table className="figures-edit">
      <tbody>
        {figures.map((figure, index) => (
          <React.Fragment key={`figure-row-${index}`}>
            <tr>
              <td
                className={`a1b2 ${classesForFigureA1B2(
                  figures,
                  index,
                  openIndices,
                  true
                )}`.trim()}
              >
                {labelForBeats(sumBeats(figures, index))}&nbsp;
              </td>
              <td
                className={`beats-column ${classesForFigureBeats(
                  figures,
                  index,
                  openIndices,
                  true
                )}`.trim()}
              >
                {figureBeats(figure)}
              </td>
              <td className="figure-edit-text-and-menu-dots">
                <FigureMenu
                  figure={figure}
                  index={index}
                  figures={figures}
                  onToggleProgression={onToggleProgression}
                  onDuplicate={onDuplicate}
                  onDelete={onDelete}
                  onMove={onMove}
                />
                <a
                  href=""
                  className="figure-view"
                  id={`figure-${index}`}
                  onClick={(event) => {
                    event.preventDefault()
                    onSelectFigure(index)
                  }}
                >
                  <span dangerouslySetInnerHTML={{ __html: htmls[index] }} />
                </a>
              </td>
            </tr>
            {editIndex === index ? (
              <tr>
                <td
                  className={`a1b2 ${classesForFigureA1B2(
                    figures,
                    index,
                    openIndices,
                    false
                  )}`.trim()}
                >
                  &nbsp;
                </td>
                <td
                  className={`beats-column ${classesForFigureBeats(
                    figures,
                    index,
                    openIndices,
                    false
                  )}`.trim()}
                ></td>
                <td>
                  <FigureEditor
                    figure={figure}
                    index={index}
                    dialect={figureDialect}
                    moveOptions={moveOptions}
                    onChangeMove={(alias) => onChangeMove(index, alias)}
                    onChangeParameter={(parameterIndex, value) =>
                      onChangeParameter(index, parameterIndex, value)
                    }
                    onChangeNote={(note) => onChangeNote(index, note)}
                  />
                </td>
              </tr>
            ) : null}
          </React.Fragment>
        ))}
      </tbody>
    </table>
  )
}
