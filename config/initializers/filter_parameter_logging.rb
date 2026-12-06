# Be sure to restart your server when you modify this file.

# Configure sensitive parameters which will be filtered from the log file.
#
# `password` alone was not enough: with the log level raised, email addresses,
# reset/unlock tokens, CSRF tokens and secrets would be written to the log or
# to an exception reporter. Parameter filtering matches substrings, so these
# entries also cover `password_confirmation`, `reset_password_token`,
# `authenticity_token`, `client_secret` and similar names.
Rails.application.config.filter_parameters += [
  :password,
  :password_confirmation,
  :email,
  :token,
  :secret,
  :authenticity_token,
  :admin_bootstrap_token
]
