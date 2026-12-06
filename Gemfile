source 'https://rubygems.org'

gem 'bootsnap'
gem 'listen'

# Bundle edge Rails instead: gem 'rails', github: 'rails/rails'
gem 'rails', '~> 8.1.4'

gem 'pg'
# Puma 6.6+ builds on Ruby 3.4; 8.1 is the current line and supports
# systemd's Type=notify/WatchdogSec.
gem 'puma', '~> 8.1'
gem 'sd_notify'

# The stylesheet is frozen in app/assets/stylesheets/application.css; there is
# no Sass compilation at runtime or build time any more.

gem 'mini_racer'   # 0.19+ ships libv8-node; the old mini_racer 0.2/libv8 6.7 pair cannot build on Ruby 3.x

# jQuery, jQuery UI, AngularJS, Bootstrap and friends are npm packages now and
# are bundled by esbuild; the asset-pipeline gems for them are gone.

# Turbolinks is more hassle than it's worth right now
# gem 'turbolinks' '~> 5.x'
# this fixed some turbolinks bugs, but didn't play with angular
# gem 'jquery-turbolinks'

# Use ActiveModel has_secure_password
# gem 'bcrypt', '~> 3.1.7'

# Use Capistrano for deployment
# gem 'capistrano-rails', group: :development

group :development do
  gem 'web-console' # Access an IRB console on exception pages or by using <%= console %> in views
  gem "spring"
  gem 'spring-commands-rspec'
end

group :development, :test do
  # 4.0.2 sets the deprecated `fixture_path=`, which Rails 7.1 warns about and
  # 7.2 removes. 6.1 is the release that supports Rails 7.1.
  gem 'rspec-rails', '~> 6.1'   # we need it in develop for it's generators
  gem 'factory_bot_rails'
  gem 'pry'
  gem 'pry-doc'
  # The old 0.4.9 pin pulled pry 0.12/binding_of_caller 0.8, which do not load
  # on Ruby 3.4 (`=~` was removed from Module in 3.2).
  gem 'pry-stack_explorer'
end

group :test do
  # 3.33 required the `matrix` stdlib, which stopped being a default gem in
  # Ruby 3.1 and is absent from 3.4. 3.40 drops it and still supports Ruby 2.7+.
  gem 'capybara', '~> 3.40'
  gem 'selenium-webdriver', '~> 4.0'
  gem 'simplecov', '~> 0.21.2', require: false
end

# Sprockets still serves the esbuild/dart-sass outputs from app/assets/builds.
gem 'sprockets'
gem 'sprockets-rails'

gem 'devise'

# Throttle login, password-reset and registration attempts (F-08).
gem 'rack-attack', '~> 6.8'

gem 'redcarpet'

gem 'rails-controller-testing'

gem 'actionview-encoded_mail_to'
