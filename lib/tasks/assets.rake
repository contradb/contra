# Webpacker used to compile the pack from an assets:precompile hook. esbuild and
# dart-sass are plain yarn scripts, so hook them here: `bin/rails
# assets:precompile` (the production deploy does exactly this) must not ship a
# stale or missing app/assets/builds. Depend on yarn:install explicitly, because
# Rake runs prerequisites in definition order and this file can load before the
# railties that add yarn:install to assets:precompile.
namespace :assets do
  desc "Build the JavaScript bundles and application.css (yarn build)"
  task bundles: ['yarn:install'] do
    unless system('./bin/yarn build')
      raise "Command './bin/yarn build' failed - is Node 26 installed?"
    end
  end
end

Rake::Task['assets:precompile'].enhance(['assets:bundles']) if Rake::Task.task_defined?('assets:precompile')
