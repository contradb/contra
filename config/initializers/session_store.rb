# Be sure to restart your server when you modify this file.

# Lax keeps the session cookie off cross-site POSTs (CSRF) while still sending
# it on ordinary top-level navigation. `secure` is implied by force_ssl in
# production, but set it explicitly so the cookie is never sent over http there.
Rails.application.config.session_store :cookie_store,
  key: '_contra_session',
  same_site: :lax,
  secure: Rails.env.production?
