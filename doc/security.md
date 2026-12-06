# Security notes

This file records interim security controls on the live `master` branch
(Rails 5.2 / Ruby 2.6 / AngularJS). The long-term fixes live on `final/2026`.

## Content Security Policy (CSP)

`config/initializers/content_security_policy.rb` sends a
`Content-Security-Policy-Report-Only` header on every HTML response. The policy
is deliberately **report-only**: the legacy front end relies on AngularJS
(`unsafe-eval`) and inline `<script>`/`style` content, so enforcing a strict
policy would break the dance and program editors.

What the interim policy covers:

- `default-src 'self'`, `base-uri 'self'`, `object-src 'none'`,
  `frame-ancestors 'none'`, `form-action 'self'`, `connect-src 'self'`.
- `script-src` allows `'self'`, `'unsafe-inline'` and `'unsafe-eval'` for
  AngularJS and the inline dance-form script.
- `style-src` allows Google Fonts (`https://fonts.googleapis.com`) and inline
  styles; `font-src` allows `https://fonts.gstatic.com`.
- `img-src 'self' data: https:`.

This is defense-in-depth, not a fix for the end-of-life dependency stack. The
full remediation is the `final/2026` upgrade (Rails 8 / Ruby 4 / React), which
ships an enforcing, nonce-based CSP without `unsafe-inline` or `unsafe-eval`.
Until then:

- Set `CSP_REPORT_URI` to a report collector to see what would break under
  enforcement. Without it, violations only appear in the browser console.
- Do not flip `content_security_policy_report_only` to `false` on `master`
  without first removing the inline scripts and the AngularJS dependency.
- Rails already sends `X-Frame-Options: SAMEORIGIN` by default, so cross-origin
  framing is blocked even though `frame-ancestors` is only reported.
- Track the Rails/Ruby/Node upgrades and dependency advisories separately; a
  report-only CSP does not patch vulnerable gems.
