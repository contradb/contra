// Pure row helpers for the program activities editor.
//
// These mirror app/assets/javascripts/programs.js (the AngularJS version) so
// selections move exactly the way they used to. The old code reordered the
// array in place; these return a new array, which React needs, but the sort
// keys and the tie-breaking are identical.

export type ActivityInit = {
  text?: string | null
  dance_id?: number | string | null
}

export type DanceHash = {
  title: string
  choreographer: string
  id: number | string
}

export type DanceOption = DanceHash & { displayText: string }

export type Activity = {
  uid: number
  text: string
  danceId: string
  danceText: string
  checked: boolean
}

export type Checkable = { checked: boolean }

let nextUid = 1

export function newActivity(): Activity {
  return {
    uid: nextUid++,
    text: "",
    danceId: "",
    danceText: "",
    checked: false,
  }
}

// Old `massageDanceAutocompleteHashes`: synthesize displayText, then append
// " (#id)" until the text is unique. Kept verbatim, repeated appends included.
export function massageDanceAutocompleteHashes(
  dances: DanceHash[]
): DanceOption[] {
  const options: DanceOption[] = dances.map((dance) => ({
    ...dance,
    displayText: `${dance.title} by ${dance.choreographer}`,
  }))
  const seen = new Set<string>()
  options.forEach((option) => {
    while (seen.has(option.displayText)) {
      option.displayText += ` (#${option.id})`
    }
    seen.add(option.displayText)
  })
  return options
}

export function findDanceByDisplayText(
  displayText: string,
  dances: DanceOption[]
): DanceOption | undefined {
  return dances.find((dance) => dance.displayText === displayText)
}

export function findDanceById(
  danceId: string,
  dances: DanceOption[]
): DanceOption | undefined {
  return dances.find((dance) => String(dance.id) === danceId)
}

export function activitiesFromServer(
  activities: ActivityInit[],
  dances: DanceOption[]
): Activity[] {
  return activities.map((activity) => {
    const danceId =
      activity.dance_id === null || activity.dance_id === undefined
        ? ""
        : String(activity.dance_id)
    const dance = danceId ? findDanceById(danceId, dances) : undefined
    return {
      uid: nextUid++,
      text: activity.text ?? "",
      danceId,
      danceText: dance ? dance.displayText : "",
      checked: false,
    }
  })
}

export function checkedActivityCount(activities: Checkable[]): number {
  return activities.filter((activity) => activity.checked).length
}

// `addActivity`: append an empty row and check only it.
export function addActivity(activities: Activity[]): Activity[] {
  const appended = [...activities, newActivity()]
  return appended.map((activity, index) => ({
    ...activity,
    checked: index === appended.length - 1,
  }))
}

export function selectAllActivities<T extends Checkable>(activities: T[]): T[] {
  return activities.map((activity) => ({ ...activity, checked: true }))
}

export function deselectAllActivities<T extends Checkable>(
  activities: T[]
): T[] {
  return activities.map((activity) => ({ ...activity, checked: false }))
}

export function deleteSelectedActivities<T extends Checkable>(
  activities: T[]
): T[] {
  return activities.filter((activity) => !activity.checked)
}

export function moveSelectedActivitiesToTop<T extends Checkable>(
  activities: T[]
): T[] {
  return [
    ...activities.filter((activity) => activity.checked),
    ...activities.filter((activity) => !activity.checked),
  ]
}

export function moveSelectedActivitiesToBottom<T extends Checkable>(
  activities: T[]
): T[] {
  return [
    ...activities.filter((activity) => !activity.checked),
    ...activities.filter((activity) => activity.checked),
  ]
}

// The old comment: "if you move by integral N, then you get crazy ties, so
// you can specify fractional positive N (typically 1.5) to get better
// behavior." Sort keys are assigned per item, then a stable sort applies them.
export function moveSelectedActivitiesUpNIndices<T extends Checkable>(
  activities: T[],
  n: number
): T[] {
  if (n < 0) throw new Error("Argument out of bounds")
  const keyed: Array<[number, T]> = []
  let j = 0
  for (let i = 0; i < activities.length;) {
    const checked = activities[i].checked
    keyed.push([checked ? j - n : i, activities[i]])
    i++
    if (!checked) j = i
  }
  keyed.sort((a, b) => a[0] - b[0])
  return keyed.map(([, activity]) => activity)
}

export function moveSelectedActivitiesDownNIndices<T extends Checkable>(
  activities: T[],
  n: number
): T[] {
  if (n < 0) throw new Error("Argument out of bounds")
  const keyed: Array<[number, T]> = []
  let i: number
  let j: number
  for (j = i = activities.length - 1; i >= 0;) {
    const checked = activities[i].checked
    keyed.push([checked ? j + n : i, activities[i]])
    i--
    if (!checked) j = i
  }
  keyed.sort((a, b) => a[0] - b[0])
  return keyed.map(([, activity]) => activity)
}

// Drag and drop: ids are `activity-row-N`; from index is removed, then the
// row is inserted at the to index (the old `drop` semantics).
const ROW_ID_PREFIX = "activity-row-"

export function activityRowIndex(id: string | null | undefined): number | null {
  if (!id || !id.startsWith(ROW_ID_PREFIX)) return null
  const index = Number.parseInt(id.slice(ROW_ID_PREFIX.length), 10)
  return Number.isNaN(index) ? null : index
}

export function moveRow<T>(activities: T[], from: number, to: number): T[] {
  if (from < 0 || from >= activities.length) return activities
  const moved = activities.slice()
  const [row] = moved.splice(from, 1)
  moved.splice(to, 0, row)
  return moved
}
