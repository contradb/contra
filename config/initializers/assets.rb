# Be sure to restart your server when you modify this file.

# Version of your assets, change this if you want to expire all your assets.
Rails.application.config.assets.version = '1.0'

# esbuild writes the JavaScript bundles here (`yarn build`), and Sprockets
# serves those outputs. application.css itself is the frozen compiled
# stylesheet in app/assets/stylesheets.
Rails.application.config.assets.paths.unshift Rails.root.join('app/assets/builds')

# The frozen visual layer vendors the few Bootstrap/jQuery UI files it
# references, so the stylesheet no longer depends on node_modules at runtime.
Rails.application.config.assets.paths << Rails.root.join('app/assets/fonts')

# The frozen stylesheet has plain relative url()s (Bootstrap fonts, jQuery UI
# theme images). Rewrite them to digested asset URLs and precompile the files
# they point at.
require Rails.root.join('lib/bundle_asset_url_processor')
Rails.application.config.assets.configure do |environment|
  environment.register_postprocessor 'text/css', BundleAssetUrlProcessor
end

# Precompile additional assets.
# application.js, application.css, and all non-JS/CSS in the app/assets
# folder are already added.
# Rails.application.config.assets.precompile += %w( admin.js admin.css )
