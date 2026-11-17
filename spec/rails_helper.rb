require 'devise'
require 'support/controller_macros'
require 'support/capybara'
require 'retries'

# This file is copied to spec/ when you run 'rails generate rspec:install'
ENV['RAILS_ENV'] ||= 'test'
require File.expand_path('../../config/environment', __FILE__)
# Prevent database truncation if the environment is production
abort("The Rails environment is running in production mode!") if Rails.env.production?
require 'rspec/rails'           # booped above "require 'spec_helper'" to fix zeus problem
require 'spec_helper'
# Add additional requires below this line. Rails is not loaded until this point!

require "selenium/webdriver"

Capybara.register_driver :chrome do |app|
  Capybara::Selenium::Driver.new(app, browser: :chrome)
end

STANDARD_SCREEN_WIDTH = 2048
STANDARD_SCREEN_HEIGHT = 1400

Capybara.register_driver :headless_chrome do |app|
  capabilities = Selenium::WebDriver::Remote::Capabilities.chrome(
    chromeOptions: {
      args: ["window-size=#{STANDARD_SCREEN_WIDTH},#{STANDARD_SCREEN_HEIGHT}", "headless"],
      w3c: false,
    }
  )

  Capybara::Selenium::Driver.new(app, browser: :chrome, desired_capabilities: capabilities)
end


Capybara.javascript_driver = :headless_chrome
# Capybara.javascript_driver = :chrome

# this only kinda works in headed mode, because of minimum sized chrome restrictions.
def with_phone_screen(&block)
  set_phone_screen
  block.call
ensure
  set_desktop_screen
end

def phone_screen?
  :phone == Thread.current[:screen_mode]
end

def set_phone_screen
  handle = Capybara.page.driver.current_window_handle
  Capybara.page.driver.resize_window_to(handle, 375, 667)
  Thread.current[:screen_mode] = :phone
end

def set_desktop_screen
  handle = Capybara.page.driver.current_window_handle
  Capybara.page.driver.resize_window_to(handle, STANDARD_SCREEN_WIDTH, STANDARD_SCREEN_HEIGHT)
  Thread.current[:screen_mode] = nil
end

Capybara.server = :puma

# Requires supporting ruby files with custom matchers and macros, etc, in
# spec/support/ and its subdirectories. Files matching `spec/**/*_spec.rb` are
# run as spec files by default. This means that files in spec/support that end
# in _spec.rb will both be required and run as specs, causing the specs to be
# run twice. It is recommended that you do not name files matching this glob to
# end with _spec.rb. You can configure this pattern with the --pattern
# option on the command line or in ~/.rspec, .rspec or `.rspec-local`.
#
# The following line is provided for convenience purposes. It has the downside
# of increasing the boot-up time by auto-requiring all files in the support
# directory. Alternatively, in the individual `*_spec.rb` files, manually
# require only the support files necessary.
#
Dir[Rails.root.join('spec/support/**/*.rb')].each { |f| require f }

# Checks for pending migrations before tests are run.
# If you are not using ActiveRecord, you can remove this line.
ActiveRecord::Migration.maintain_test_schema!

RSpec.configure do |config|
  # Remove this line if you're not using ActiveRecord or ActiveRecord fixtures
  # config.fixture_path = "#{::Rails.root}/spec/fixtures"


  # When APP_HOST is set the specs drive some other server (e.g. the Next.js
  # app) over HTTP. That server can't see uncommitted rows, so skip the
  # transaction and truncate after each example instead.
  config.use_transactional_fixtures = ENV['APP_HOST'].nil?
  if ENV['APP_HOST']
    Capybara.run_server = false
    Capybara.app_host = ENV['APP_HOST']
    config.after(:each) do
      tables = ActiveRecord::Base.connection.tables - %w(schema_migrations ar_internal_metadata)
      ActiveRecord::Base.connection.execute("TRUNCATE #{tables.join(',')} RESTART IDENTITY CASCADE")
    end
  end


  # RSpec Rails can automatically mix in different behaviours to your tests
  # based on their file location, for example enabling you to call `get` and
  # `post` in specs under `spec/controllers`.
  #
  # You can disable this behaviour by removing the line below, and instead
  # explicitly tag your specs with their type, e.g.:
  #
  #     RSpec.describe UsersController, :type => :controller do
  #       # ...
  #     end
  #
  # The different available types are documented in the features, such as in
  # https://relishapp.com/rspec/rspec-rails/docs
  config.infer_spec_type_from_file_location!

  # include devise helpers as per 
  # http://stackoverflow.com/questions/4308094/all-ruby-tests-raising-undefined-method-authenticate-for-nilnilclass
  config.include Devise::Test::ControllerHelpers, type: :controller
  # and also as per http://stackoverflow.com/questions/13005444/testing-views-that-use-devise-with-rspec
  config.include Devise::Test::ControllerHelpers, type: :view

  config.extend ControllerMacros, :type => :controller

  config.include FactoryGirl::Syntax::Methods

  # I was not getting logged out between feature tests. 
  # Reading this:
  # https://github.com/plataformatec/devise/wiki/How-To:-Test-with-Capybara
  # suggested this change. 
  # There seems to be negligable performance difference to do it on every test. 
  config.after :each do
    Warden.test_reset! if defined? Warden.test_reset! # guard for during model tests, huh.
  end

  config.include Retries
end

require 'login_helper'
