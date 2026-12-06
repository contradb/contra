# Be sure to restart your server when you modify this file.

# Enforced by default. Set CSP_REPORT_ONLY=1 to roll out in report-only mode
# first; the policy is identical, only the header name changes.
#
# script-src has no 'unsafe-inline': views must use javascript_include_tag (or
# a nonce), and the only <script> elements with inline bodies are
# type="application/json" data blocks, which are not executed.
#
# style-src keeps 'unsafe-inline' because the figures link cloud computes a
# font-size per term and React components set style props. Those are style
# attributes, which nonces cannot cover; removing them needs a visual change
# and is tracked separately. The script side is still strict.
Rails.application.config.content_security_policy do |policy|
  policy.default_src :self
  policy.font_src    :self
  policy.img_src     :self, :data
  policy.object_src  :none
  policy.script_src  :self
  policy.style_src   :self, :unsafe_inline
  policy.connect_src :self
  policy.base_uri    :self
  policy.form_action :self
  policy.frame_ancestors :none
end

Rails.application.config.content_security_policy_nonce_generator = ->(_request) { SecureRandom.base64(16) }
Rails.application.config.content_security_policy_nonce_directives = %w[script-src]
Rails.application.config.content_security_policy_report_only = ENV['CSP_REPORT_ONLY'] == '1'
