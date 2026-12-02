# Be sure to restart your server when you modify this file.

# Version of your assets, change this if you want to expire all your assets.
Rails.application.config.assets.version = '1.0'

# esbuild writes the JavaScript bundles and dart-sass writes application.css
# here (`yarn build`), and Sprockets only serves those outputs. The unshift
# matters: app/assets/builds/application.css must win over the Sass source of
# the same logical path, because Sprockets must not compile the Sass any more
# (it is dart-sass now, and the source uses `@use`/`meta.load-css`).
Rails.application.config.assets.paths.unshift Rails.root.join('app/assets/builds')

# Add Yarn node_modules folder to the asset load path.
Rails.application.config.assets.paths << Rails.root.join('node_modules')

# dart-sass writes plain relative url()s into the stylesheet (bootstrap fonts,
# jQuery UI theme images). Rewrite them to digested asset URLs and precompile
# the files they point at.
require Rails.root.join('lib/bundle_asset_url_processor')
Rails.application.config.assets.configure do |environment|
  environment.register_postprocessor 'text/css', BundleAssetUrlProcessor
end

# Precompile additional assets.
# application.js, application.css, and all non-JS/CSS in the app/assets
# folder are already added.
# Rails.application.config.assets.precompile += %w( admin.js admin.css )
