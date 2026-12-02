source 'https://rubygems.org'
source 'https://rails-assets.org' do
  gem 'rails-assets-angucomplete-alt'
  gem 'rails-assets-angular'   # dependency of angucomplete-alt; listed here so Bundler fetches it from rails-assets.org
end

gem 'bootsnap'
gem 'listen'

gem 'angularjs-rails', '~> 1.4', '>= 1.4.7'

# Bundle edge Rails instead: gem 'rails', github: 'rails/rails'
gem 'rails', '~> 6.0.6'

# 1.3.5 removed the logger require that Rails < 7.1.3.3 depends on, which breaks
# boot with "uninitialized constant ActiveSupport::LoggerThreadSafeLevel::Logger".
# Drop this pin when the ladder reaches Rails 7.1.3.3 or later.
gem 'concurrent-ruby', '< 1.3.5'

gem 'pg'
gem 'puma'
gem 'sd_notify'

# Use SCSS for stylesheets
gem 'sassc-rails'
# Use Uglifier as compressor for JavaScript assets
gem 'uglifier', '>= 1.3.0'

gem 'mini_racer'

# Use jquery as the JavaScript library
gem 'jquery-rails'
gem 'jquery-ui-rails'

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

# Babel JS cross-compiler http://nandovieira.com/using-es2015-with-asset-pipeline-on-ruby-on-rails
# gem 'sprockets', '~> 4.x'
# gem 'sprockets-es6'
# gem 'babel-schmooze-sprockets'
gem 'sprockets'
gem 'sprockets-es6'


# Helpers for Twitter Bootstrap
gem 'bootstrap-sass', '>= 3.4.1'
gem 'bootstrap-toggle-rails'
gem 'sprockets-rails' # , '~> 2.3.2'

gem 'devise'

gem 'redcarpet'

gem 'rails-controller-testing'

gem 'jquery-datatables-rails', git: 'https://github.com/contradb/jquery-datatables-rails.git'
gem 'ajax-datatables-rails'

gem 'actionview-encoded_mail_to'

gem 'webpacker', '~> 4.x'
