import * as React from "react"
import { ActivityRow } from "./activity-row"
import { ActivitiesToolbar } from "./toolbar"
import {
  activityRowIndex,
  activitiesFromServer,
  addActivity,
  checkedActivityCount,
  deleteSelectedActivities,
  deselectAllActivities,
  massageDanceAutocompleteHashes,
  moveRow,
  moveSelectedActivitiesDownNIndices,
  moveSelectedActivitiesToBottom,
  moveSelectedActivitiesToTop,
  moveSelectedActivitiesUpNIndices,
  selectAllActivities,
} from "./helpers"
import type { Activity, ActivityInit, DanceHash, DanceOption } from "./helpers"

// The old editor always moved selections by 1.5 rows, which is what keeps
// ties between neighbouring rows behaving the way they did.
const FRACTIONAL_MOVE = 1.5

type Props = {
  activities: ActivityInit[]
  dances: DanceHash[]
}

export function ProgramActivitiesEditor({ activities, dances }: Props) {
  const danceOptions = React.useMemo(
    () => massageDanceAutocompleteHashes(dances),
    [dances]
  )
  const danceTexts = React.useMemo(
    () => danceOptions.map((dance) => dance.displayText),
    [danceOptions]
  )
  const [rows, setRows] = React.useState<Activity[]>(() =>
    activitiesFromServer(activities, danceOptions)
  )
  const [dragOriginUid, setDragOriginUid] = React.useState<number | null>(null)
  const [dropTargetUid, setDropTargetUid] = React.useState<number | null>(null)

  const update = (uid: number, change: Partial<Activity>) => {
    setRows((previous) =>
      previous.map((row) => (row.uid === uid ? { ...row, ...change } : row))
    )
  }

  const handleCheckedChange = (activity: Activity, checked: boolean) => {
    update(activity.uid, { checked })
  }

  const handleTextChange = (activity: Activity, text: string) => {
    update(activity.uid, { text })
  }

  // Old selected-object behaviour: editing the box without picking a result
  // clears the dance id, even though the typed text stays visible.
  const handleDanceTextChange = (activity: Activity, danceText: string) => {
    update(activity.uid, { danceText, danceId: "" })
  }

  const handleDanceSelect = (activity: Activity, dance: DanceOption) => {
    update(activity.uid, {
      danceId: String(dance.id),
      danceText: dance.displayText,
    })
  }

  const handleAdd = () => {
    setRows((previous) => addActivity(previous))
  }
  const handleSelectAll = () => {
    setRows((previous) => selectAllActivities(previous))
  }
  const handleSelectNone = () => {
    setRows((previous) => deselectAllActivities(previous))
  }
  const handleDeleteSelected = () => {
    const count = checkedActivityCount(rows)
    if (count === 0) return
    const suffix = count === 1 ? " row?" : " rows?"
    if (window.confirm(`Delete ${count}${suffix}`)) {
      setRows((previous) => deleteSelectedActivities(previous))
    }
  }
  const handleMoveUp = () => {
    setRows((previous) =>
      moveSelectedActivitiesUpNIndices(previous, FRACTIONAL_MOVE)
    )
  }
  const handleMoveDown = () => {
    setRows((previous) =>
      moveSelectedActivitiesDownNIndices(previous, FRACTIONAL_MOVE)
    )
  }
  const handleMoveToTop = () => {
    setRows((previous) => moveSelectedActivitiesToTop(previous))
  }
  const handleMoveToBottom = () => {
    setRows((previous) => moveSelectedActivitiesToBottom(previous))
  }

  const handleDragStart = (
    activity: Activity,
    index: number,
    event: React.DragEvent<HTMLDivElement>
  ) => {
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move"
      event.dataTransfer.setData("text/plain", `activity-row-${index}`)
    }
    setDragOriginUid(activity.uid)
  }

  const handleDragEnter = (
    activity: Activity,
    event: React.DragEvent<HTMLDivElement>
  ) => {
    event.preventDefault()
    event.stopPropagation()
    if (dragOriginUid !== null && activity.uid !== dragOriginUid) {
      setDropTargetUid(activity.uid)
    }
  }

  const handleDragOver = (
    activity: Activity,
    event: React.DragEvent<HTMLDivElement>
  ) => {
    handleDragEnter(activity, event)
  }

  const handleDragLeave = (
    activity: Activity,
    event: React.DragEvent<HTMLDivElement>
  ) => {
    event.preventDefault()
    event.stopPropagation()
    const related = event.relatedTarget as Node | null
    if (!related || !event.currentTarget.contains(related)) {
      setDropTargetUid((previous) =>
        previous === activity.uid ? null : previous
      )
    }
  }

  const handleDragEnd = () => {
    setDragOriginUid(null)
    setDropTargetUid(null)
  }

  const handleDrop = (
    index: number,
    event: React.DragEvent<HTMLDivElement>
  ) => {
    event.preventDefault()
    event.stopPropagation()
    const from = activityRowIndex(
      event.dataTransfer ? event.dataTransfer.getData("text/plain") : null
    )
    if (from !== null) {
      setRows((previous) => moveRow(previous, from, index))
    }
    setDragOriginUid(null)
    setDropTargetUid(null)
  }

  return (
    <>
      <ActivitiesToolbar
        selectedCount={checkedActivityCount(rows)}
        onAdd={handleAdd}
        onSelectAll={handleSelectAll}
        onSelectNone={handleSelectNone}
        onDeleteSelected={handleDeleteSelected}
        onMoveUp={handleMoveUp}
        onMoveDown={handleMoveDown}
        onMoveToTop={handleMoveToTop}
        onMoveToBottom={handleMoveToBottom}
      />
      <div className="container">
        {rows.map((activity, index) => (
          <ActivityRow
            key={activity.uid}
            index={index}
            activity={activity}
            dances={danceOptions}
            danceTexts={danceTexts}
            isDragOrigin={dragOriginUid === activity.uid}
            isDropTarget={dropTargetUid === activity.uid}
            onCheckedChange={handleCheckedChange}
            onTextChange={handleTextChange}
            onDanceTextChange={handleDanceTextChange}
            onDanceSelect={handleDanceSelect}
            onDragStart={handleDragStart}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDragEnd={handleDragEnd}
            onDrop={handleDrop}
          />
        ))}
      </div>
    </>
  )
}

export default ProgramActivitiesEditor
