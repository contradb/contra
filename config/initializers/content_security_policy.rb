# Be sure to restart your server when you modify this file.

# Content Security Policy for the legacy (Rails 5.2 / AngularJS) app.
#
# This is a REPORT-ONLY policy on purpose. The master front end still needs
# `unsafe-eval` (AngularJS compiles expressions with `new Function`) and
# `unsafe-inline` (an inline <script> in app/views/dances/_form.html.erb and the
# Angular bootstrap), so enforcing this policy today would break the dance and
# program editors. Report-only gives the browser a chance to report violations
# without changing behaviour.
#
# The complete fix is the `final/2026` upgrade, which replaces the Angular/jQuery
# front end with React/TypeScript and enforces a nonce-based policy
# (`script-src 'self'` plus a per-request nonce, no `unsafe-inline`/`unsafe-eval`,
# `object-src 'none'`, `frame-ancestors 'none'`). This file is the interim
# defense-in-depth control for the live `master` branch; do not mistake it for
# enforcement.
#
# To collect reports, point CSP_REPORT_URI at a collector and redeploy. Without
# it the policy is still sent and violations appear in the browser console.
#
# See doc/security.md for the migration notes.

Rails.application.config.content_security_policy do |policy|
  policy.default_src     :self
  policy.base_uri        :self
  policy.object_src      :none
  policy.frame_ancestors :none
  policy.form_action     :self
  policy.connect_src     :self

  # AngularJS 1.x needs `unsafe-eval`; the dance form's inline script and
  # Angular's bootstrap need `unsafe-inline`. Both go away with final/2026.
  policy.script_src      :self, :unsafe_inline, :unsafe_eval

  # Google Fonts is loaded from the layout; Bootstrap/Angular templates use
  # inline style attributes.
  policy.style_src       :self, :unsafe_inline, 'https://fonts.googleapis.com'
  policy.font_src        :self, 'https://fonts.gstatic.com', :data
  policy.img_src         :self, :data, :https

  policy.report_uri ENV['CSP_REPORT_URI'] if ENV['CSP_REPORT_URI'].present?
end

# Report-only: see the header comment. Flip this to false only after the
# final/2026 front end (or an equivalent nonce-based refactor) has landed and
# the violation reports are clean.
Rails.application.config.content_security_policy_report_only = true
