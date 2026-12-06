# Rate limits for the authentication endpoints.
#
# Devise's :lockable module locks an individual account after repeated failed
# sign-ins, but it does not stop an attacker from spraying one password across
# many accounts (credential stuffing), or from hammering the password-reset and
# registration endpoints. Rack::Attack adds per-IP and per-email limits on top
# of that.
#
# Counters live in Rails.cache. The default production cache is a file store,
# which is shared by all Puma threads and processes on this host; a future
# multi-host deployment needs a shared store (Redis/Memcached) instead.
#
# See the security review finding F-08.
class Rack::Attack
  Rack::Attack.cache.store = Rails.cache

  # Development and the test suite talk to the app over loopback. Never
  # throttle those requests.
  safelist("allow-localhost") do |req|
    ["127.0.0.1", "::1"].include?(req.ip)
  end

  # All sign-in attempts from one address, whether or not the email exists.
  throttle("logins/ip", limit: 10, period: 1.minute) do |req|
    req.ip if req.post? && req.path == "/users/sign_in"
  end

  # Repeated guesses against one account, which also keeps the account from
  # being locked out by an attacker as quickly as :lockable alone would allow.
  throttle("logins/email", limit: 5, period: 1.minute) do |req|
    if req.post? && req.path == "/users/sign_in"
      begin
        req.params.dig("user", "email").to_s.downcase.strip.presence
      rescue StandardError
        # A malformed body is rejected by Rails; do not turn it into a 500 here.
        nil
      end
    end
  end

  # Password-reset emails are expensive to send and are an enumeration and
  # mailbox-flooding vector.
  throttle("password-resets/ip", limit: 5, period: 1.hour) do |req|
    req.ip if req.post? && req.path == "/users/password"
  end

  # Account creation.
  throttle("registrations/ip", limit: 10, period: 1.hour) do |req|
    req.ip if req.post? && req.path == "/users"
  end

  # Keep the response generic. Do not disclose which limit was hit.
  Rack::Attack.throttled_responder = lambda do |_req|
    [429, {"Content-Type" => "text/plain"}, ["Too many requests. Please try again later.\n"]]
  end
end
