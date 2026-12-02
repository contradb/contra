source 'https://rubygems.org'

gem 'bootsnap'
gem 'listen'

# Bundle edge Rails instead: gem 'rails', github: 'rails/rails'
gem 'rails', '~> 7.1.6'

gem 'pg'
gem 'puma', '~> 5.6'   # 5.6.x is the security-fixed 5.x line; puma 8 comes with Ruby 3.4 in the Rails ladder
gem 'sd_notify'

# Puma 5 refuses to boot under Rack 3. Rails 7.1 accepts both, so stay on the
# 2.2 security line until the Ruby 3.4 step brings Puma 6+ (which requires Rack 3).
gem 'rack', '~> 2.2'

# Psych 5 breaks libv8 6.7's extconf when mini_racer is compiled on Ruby 2.7
# (Psych::Parser#parse is gone). Rails 7.1 runs fine on the Psych 3.3 that Ruby
# 2.7 ships; the Ruby 3.4 step replaces mini_racer/libv8 and this pin with it.
gem 'psych', '~> 3.3'

# Sass for the stylesheet that dart-sass does not compile (i.e. nothing today;
# kept for the Sprockets engine until Phase 5 removes Sprockets).
gem 'sassc-rails'

gem 'mini_racer'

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
  gem 'rspec-rails'             # we need it in develop for it's generators
  gem 'factory_girl_rails'
  gem 'pry'
  gem 'pry-doc'
  gem 'pry-stack_explorer', '~> 0.4.9.3'
end

group :test do
  gem 'capybara'
  gem 'capybara-selenium'
  gem 'simplecov', '~> 0.21.2', require: false
end

# Sprockets still serves the esbuild/dart-sass outputs from app/assets/builds.
gem 'sprockets'
gem 'sprockets-rails'

gem 'devise'

gem 'redcarpet'

gem 'rails-controller-testing'

gem 'actionview-encoded_mail_to'
