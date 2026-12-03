import * as React from "react"
import { Autocomplete } from "../ui/autocomplete"
import { findDanceByDisplayText } from "./helpers"
import type { Activity, DanceOption } from "./helpers"

type Props = {
  index: number
  activity: Activity
  dances: DanceOption[]
  danceTexts: string[]
  isDragOrigin: boolean
  isDropTarget: boolean
  onCheckedChange: (activity: Activity, checked: boolean) => void
  onTextChange: (activity: Activity, text: string) => void
  onDanceTextChange: (activity: Activity, text: string) => void
  onDanceSelect: (activity: Activity, dance: DanceOption) => void
  onDragStart: (
    activity: Activity,
    index: number,
    event: React.DragEvent<HTMLDivElement>
  ) => void
  onDragEnter: (
    activity: Activity,
    event: React.DragEvent<HTMLDivElement>
  ) => void
  onDragOver: (
    activity: Activity,
    event: React.DragEvent<HTMLDivElement>
  ) => void
  onDragLeave: (
    activity: Activity,
    event: React.DragEvent<HTMLDivElement>
  ) => void
  onDragEnd: () => void
  onDrop: (index: number, event: React.DragEvent<HTMLDivElement>) => void
}

// One row of the old ng-repeat: checkbox, row number, dance typeahead, note
// text, and the hidden dance_id. The markup and classes are the old ones.
export function ActivityRow({
  index,
  activity,
  dances,
  danceTexts,
  isDragOrigin,
  isDropTarget,
  onCheckedChange,
  onTextChange,
  onDanceTextChange,
  onDanceSelect,
  onDragStart,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDragEnd,
  onDrop,
}: Props) {
  const className = [
    "row",
    "activity-row",
    "contra-drop-conceivable",
    activity.checked ? "activity-checked" : "",
    isDropTarget ? "contra-drop-enthusiastic" : "",
    isDragOrigin ? "contra-drag-origin" : "",
  ]
    .filter(Boolean)
    .join(" ")

  return (
    <div
      className={className}
      id={`activity-row-${index}`}
      draggable={true}
      onDragStart={(event) => onDragStart(activity, index, event)}
      onDragEnter={(event) => onDragEnter(activity, event)}
      onDragOver={(event) => onDragOver(activity, event)}
      onDragLeave={(event) => onDragLeave(activity, event)}
      onDragEnd={onDragEnd}
      onDrop={(event) => onDrop(index, event)}
    >
      <div className="col-xs-3">
        <label>
          <input
            type="checkbox"
            name={`activivty-${index}-selected`}
            id={`activivty-${index}-selected`}
            checked={activity.checked}
            value="true"
            aria-label="select"
            title="select"
            onChange={(event) =>
              onCheckedChange(activity, event.target.checked)
            }
          />
          {"\u00a0"}
          {index + 1}.
        </label>
      </div>
      <div title="dance" aria-label="dance">
        <Autocomplete
          id={`activivty-${index}-dance`}
          value={activity.danceText}
          onChange={(value) => onDanceTextChange(activity, value)}
          onSelect={(option) => {
            const dance = findDanceByDisplayText(option.value, dances)
            if (dance) onDanceSelect(activity, dance)
          }}
          options={danceTexts}
          className="activity-dance col-xs-6"
          placeholder="Dance"
          maxLength={100}
          minLength={2}
          skin="angucomplete"
          ariaLabel="dance"
        />
      </div>
      <input
        type="text"
        value={activity.text}
        name={`program[activities_attributes][${index}][text]`}
        id={`activivty-${index}-text`}
        className="col-xs-3"
        placeholder="Note"
        aria-label="additional text"
        title="additional text"
        onChange={(event) => onTextChange(activity, event.target.value)}
      />
      <input
        type="hidden"
        value={activity.danceId}
        readOnly={true}
        name={`program[activities_attributes][${index}][dance_id]`}
        id={`activivty-${index}-dance_id`}
      />
    </div>
  )
}

export default ActivityRow
