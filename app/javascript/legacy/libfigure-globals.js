// The legacy AngularJS pages call libfigure functions as bare globals
// (moveTermsAndSubstitutionsForSelectMenu(...), deAliasMove(...), figureToHtml(...),
// ...), because Sprockets used to concatenate every libfigure file into one
// script scope. An esbuild/webpack bundle has module scope, so the legacy
// entrypoint has to publish the same names on window before the app code runs.
//
// This shim is the compatibility bridge for Phase 4. It disappears once the
// AngularJS pages are rewritten (Phase 5).

import "../libfigure/polyfill" // side effect only (Array.prototype.findIndex)
import * as util from "../libfigure/util"
import * as words from "../libfigure/words"
import * as move from "../libfigure/move"
import * as chooser from "../libfigure/chooser"
import * as param from "../libfigure/param"
import * as defineFigure from "../libfigure/define-figure"
import * as figure from "../libfigure/figure"
import * as afterFigure from "../libfigure/after-figure"
import * as dance from "../libfigure/dance"

// Order matters only for collisions; there are none that matter today.
const namespaces = [
  util,
  words,
  move,
  chooser,
  param,
  defineFigure,
  figure,
  afterFigure,
  dance,
]

for (const ns of namespaces) {
  for (const [name, value] of Object.entries(ns)) {
    if (name === "default") continue
    window[name] = value
  }
}
