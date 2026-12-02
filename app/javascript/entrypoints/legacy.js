// Legacy entrypoint: replaces app/assets/javascripts/application.js (Sprockets
// `//= require` manifest). Order is significant and mirrors the old manifest.
//
//   1. jQuery globals (window.$ / window.jQuery)
//   2. jQuery plugins (jquery-ujs, jquery-ui, bootstrap, bootstrap-toggle)
//   3. AngularJS + angular-sanitize + angucomplete-alt
//   4. libfigure published as globals, for the legacy page controllers
//   5. the page controllers themselves (dances, dialect, programs)
//
// The old-search page and its DataTables controller are gone, so there is no
// welcome/query_helper import (and no datatables.net) here.

import "./../legacy/globals"

// --- jQuery plugins ------------------------------------------------------
import "jquery-ujs"
// jquery-ui is not ESM: each file takes the "browser globals" branch and calls
// factory(jQuery) without loading its AMD dependencies, so the dependency
// order has to be spelled out here.
import "jquery-ui/ui/version"
import "jquery-ui/ui/widget"
import "jquery-ui/ui/keycode"
import "jquery-ui/ui/position"
import "jquery-ui/ui/unique-id"
import "jquery-ui/ui/widgets/menu"
import "jquery-ui/ui/widgets/autocomplete"
import "bootstrap"
import "bootstrap-toggle"

// --- AngularJS -----------------------------------------------------------
import "angular"
import "angular-sanitize"
import "angucomplete-alt"

// --- libfigure (shared with the React pack and with mini_racer) -----------
import "../legacy/libfigure-globals"

// --- legacy app code (formerly pulled in by `//= require_tree .`) ---------
import "../../assets/javascripts/dances.js"
import "../../assets/javascripts/dialect.js"
import "../../assets/javascripts/programs.js"
