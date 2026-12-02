import * as React from "react"
import { DanceEditor } from "../dance-editor/dance-editor"
import {
  FORMATION_CHOICES,
  type DanceEditorData,
  type Dialect,
} from "../dance-editor/model"
import { readJson } from "../ui/json"
import { mountReact, onReady } from "../ui/mount"

function start() {
  const data = readJson<DanceEditorData>("dance-editor-data")
  if (!data) {
    console.error("Missing #dance-editor-data JSON")
    return
  }
  const dialect = readJson<Dialect>("dialect-json") ?? {
    moves: {},
    dancers: {},
  }
  const choreographerNames =
    readJson<string[]>("choreographer-names-json") ?? []
  const formationChoices =
    readJson<string[]>("formation-choices-json") ?? FORMATION_CHOICES

  mountReact(
    "dance-editor-root",
    <DanceEditor
      data={data}
      dialect={dialect}
      choreographerNames={choreographerNames}
      formationChoices={formationChoices}
    />
  )
}

onReady(start)
