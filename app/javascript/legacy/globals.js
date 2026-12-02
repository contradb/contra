// Legacy browser globals for the jQuery / AngularJS world.
// Import this module first: it makes jQuery available exactly where the old
// Sprockets manifest made it available (window.$ / window.jQuery), which the
// legacy app code and the jQuery plugins (jquery-ujs, bootstrap, datatables,
// jquery-ui) still expect.

import $ from "jquery"

window.$ = window.jQuery = $

export default $
