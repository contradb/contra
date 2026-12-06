import * as React from "react"
import { moveTermsAndSubstitutionsForSelectMenu } from "libfigure/define-figure"
import { FigureTable } from "./figure-table"
import { FigureToolbar } from "./toolbar"
import { DanceDetailsSection, DanceHeader, PreambleSection } from "./header"
import {
  changeFigureMove,
  changeFigureNote,
  changeFigureParameter,
  createFigure,
  duplicateFigure,
  figuresJson,
  initialFigures,
  type DanceEditorData,
  type Dialect,
  type FigureMoveOption,
} from "./model"

type Props = {
  data: DanceEditorData
  dialect: Dialect
  choreographerNames: string[]
  formationChoices: string[]
}

export function DanceEditor({
  data,
  dialect,
  choreographerNames,
  formationChoices,
}: Props) {
  const [figures, setFigures] = React.useState(() =>
    initialFigures(data.figures)
  )
  const [editIndex, setEditIndex] = React.useState<number | null>(null)

  const moveOptions = React.useMemo(
    () => moveTermsAndSubstitutionsForSelectMenu(dialect) as FigureMoveOption[],
    [dialect]
  )

  React.useEffect(() => {
    if (editIndex === null) return
    const select = document.getElementById(`move-${editIndex}`)
    ;(select as HTMLSelectElement | null)?.focus()
  }, [editIndex])

  const selectFigure = (index: number) => {
    setEditIndex((current) => (current === index ? null : index))
  }

  const addFigure = () => {
    if (editIndex !== null && editIndex >= 0 && editIndex < figures.length) {
      const next = [...figures]
      next.splice(editIndex + 1, 0, createFigure())
      setFigures(next)
      setEditIndex(editIndex + 1)
      return
    }
    setFigures([createFigure(), ...figures])
    setEditIndex(0)
  }

  const removeFigure = () => {
    if (editIndex === null || editIndex < 0 || editIndex >= figures.length) {
      return
    }
    const next = figures.filter((_figure, index) => index !== editIndex)
    let nextIndex: number | null = editIndex
    if (editIndex >= next.length) nextIndex = editIndex - 1
    if (next.length === 0) nextIndex = null
    setFigures(next)
    setEditIndex(nextIndex)
  }

  const rotateFigures = () => {
    if (figures.length === 0) return
    setFigures([figures[figures.length - 1], ...figures.slice(0, -1)])
    setEditIndex(null)
  }

  const deleteFigure = (index: number) => {
    setFigures(figures.filter((_figure, figureIndex) => figureIndex !== index))
    setEditIndex(null)
  }

  const duplicate = (index: number) => {
    if (index < 0 || index >= figures.length) return
    const next = [...figures]
    next.splice(index, 0, duplicateFigure(figures[index]))
    setFigures(next)
    setEditIndex(null)
  }

  const toggleProgression = (index: number) => {
    setFigures(
      figures.map((figure, figureIndex) => {
        if (figureIndex !== index) return figure
        const next = { ...figure }
        if (next.progression) {
          delete next.progression
        } else {
          next.progression = 1
        }
        return next
      })
    )
  }

  const moveFigure = (from: number, to: number) => {
    const next = [...figures]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    setFigures(next)
    setEditIndex(null)
  }

  const changeMove = (index: number, alias: string) => {
    setFigures(
      figures.map((figure, figureIndex) =>
        figureIndex === index ? changeFigureMove(figure, alias) : figure
      )
    )
  }

  const changeParameter = (
    index: number,
    parameterIndex: number,
    value: any
  ) => {
    setFigures(
      figures.map((figure, figureIndex) =>
        figureIndex === index
          ? changeFigureParameter(figure, parameterIndex, value)
          : figure
      )
    )
  }

  const changeNote = (index: number, note: string) => {
    setFigures(
      figures.map((figure, figureIndex) =>
        figureIndex === index ? changeFigureNote(figure, note) : figure
      )
    )
  }

  const serialized = React.useMemo(() => figuresJson(figures), [figures])

  return (
    <>
      <DanceHeader
        data={data}
        choreographerNames={choreographerNames}
        formationChoices={formationChoices}
      />
      <PreambleSection preamble={data.preamble} />

      <section>
        <div id="figures">
          <FigureToolbar
            hasSelection={editIndex !== null}
            canRotate={figures.length >= 2}
            onAdd={addFigure}
            onRemove={removeFigure}
            onRotate={rotateFigures}
          />
          <FigureTable
            figures={figures}
            editIndex={editIndex}
            dialect={dialect}
            moveOptions={moveOptions}
            onChangeMove={changeMove}
            onChangeParameter={changeParameter}
            onChangeNote={changeNote}
            onToggleProgression={toggleProgression}
            onDuplicate={duplicate}
            onDelete={deleteFigure}
            onMove={moveFigure}
            onSelectFigure={selectFigure}
          />
          <div>
            <input
              type="hidden"
              id="dance-figures-json"
              name="dance[figures_json]"
              value={serialized}
            />
          </div>
        </div>
      </section>

      <DanceDetailsSection
        notes={data.notes}
        hook={data.hook}
        publish={data.publish}
      />
    </>
  )
}
