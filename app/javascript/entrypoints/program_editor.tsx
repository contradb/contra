// React entrypoint for the program activities editor. Replaces the
// AngularJS `activities_editor` app that used to live in
// app/assets/javascripts/programs.js.

import * as React from "react"
import { mountReact, onReady } from "../ui/mount"
import { readJsonOr } from "../ui/json"
import ProgramActivitiesEditor from "../program-editor/program-activities-editor"
import type { ActivityInit, DanceHash } from "../program-editor/helpers"

onReady(() => {
  const activities = readJsonOr<ActivityInit[]>("program-activities-init", [])
  const dances = readJsonOr<DanceHash[]>("program-dances-init", [])
  mountReact(
    "program-activities-root",
    <ProgramActivitiesEditor activities={activities} dances={dances} />
  )
})
