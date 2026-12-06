require_relative 'boot'

require 'rails/all'

# Require the gems listed in Gemfile, including any gems
# you've limited to :test, :development, or :production.
Bundler.require(*Rails.groups)

module Contra
  class Application < Rails::Application
    # Initialize configuration defaults for originally generated Rails version.
    config.load_defaults 8.1

    # application.css is the frozen, already minified visual layer. Do not run
    # it through sassc-rails' CSS compressor (libsass chokes on the large file).
    config.assets.css_compressor = nil

    # Settings in config/environments/* take precedence over those specified here.
    # Application configuration can go into files in config/initializers
    # -- all .rb files in that directory are automatically loaded after loading
    # the framework and any gems in your application.

    config.domain = ENV.fetch('CONTRADB_DOMAIN', 'localhost')
    # Links in email must never use cleartext http: a password-reset token sent
    # over http can be captured before force_ssl redirects the request.
    config.action_mailer.default_url_options ||= {host: config.domain, protocol: 'https'}
  end
end
