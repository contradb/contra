# Be sure to restart your server when you modify this file.

# Version of your assets, change this if you want to expire all your assets.
Rails.application.config.assets.version = '1.0'

# esbuild writes the JavaScript bundles and dart-sass writes application.css
# here (`yarn build`). The unshift matters: app/assets/builds/application.css
# must win over the Sass source of the same logical path.
Rails.application.config.assets.paths.unshift Rails.root.join('app/assets/builds')

# The two families of url() in application.css (Bootstrap glyphicons and the
# jQuery UI theme images) point at npm packages. Propshaft resolves each url()
# relative to the stylesheet's logical path, so these two directories expose
# `bootstrap/*` and `images/*` exactly as the stylesheet spells them; without
# them the digests would be missing and the fonts/images would 404.
Rails.application.config.assets.paths << Rails.root.join('node_modules/bootstrap-sass/assets/fonts')
Rails.application.config.assets.paths << Rails.root.join('node_modules/jquery-ui/themes/base')

# The Sass and legacy page-controller sources are build inputs, not served
# assets: dart-sass compiles app/assets/stylesheets/*.scss and esbuild bundles
# app/assets/javascripts/*.js into app/assets/builds.
Rails.application.config.assets.excluded_paths = [
  Rails.root.join('app/assets/stylesheets'),
  Rails.root.join('app/assets/javascripts'),
]
