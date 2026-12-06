// React entrypoint for the dialect page. Mounts DialectEditor into
// #dialect-root and reads the user's idioms embedded by the view.

import * as React from "react"
import DialectEditor from "../dialect/DialectEditor"
import { readJsonOr } from "../ui/json"
import { mountReact, onReady } from "../ui/mount"
import type { ServerIdiom } from "../dialect/logic"

onReady(() => {
  mountReact(
    "dialect-root",
    <DialectEditor
      initialIdioms={readJsonOr<ServerIdiom[]>("dialect-idioms-init", [])}
    />
  )
})
