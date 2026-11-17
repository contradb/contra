// The one entry point for libfigure, the code that understands contra dance
// figures. It runs unchanged on the server and in the browser.
//
// Import from here rather than from the individual files. The files refer to
// each other in cycles, and loading them in this order is what guarantees
// that each file's setup code finds the definitions it needs.

import "./util.js"
import "./words.js"
import "./move.js"
import "./chooser.js"
import "./param.js"
import "./define-figure.js"
import "./figure.js"
import "./after-figure.js"
import "./dance.js"

export * from "./util.js"
export * from "./words.js"
export * from "./move.js"
export * from "./chooser.js"
export * from "./param.js"
export * from "./define-figure.js"
export * from "./dance.js"
