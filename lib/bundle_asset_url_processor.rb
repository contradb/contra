# Rewrites the url() references of the dart-sass bundle to digested asset
# paths.
#
# The stylesheet is compiled by dart-sass outside the asset pipeline, so its
# url() references are the plain relative paths that Bootstrap and jQuery UI
# write (bootstrap/glyphicons-halflings-regular.woff2, images/ui-icons_*.png).
# The browser would resolve those next to /assets/application-<digest>.css, and
# Sprockets only writes digested filenames, so they would 404 in production.
#
# This postprocessor resolves each reference through Sprockets, rewrites it to
# the digested /assets URL, and links the asset so `assets:precompile` emits it.
class BundleAssetUrlProcessor
  # url(...) with an optional quote; skip data: / http(s): / //host references.
  URL = /url\(\s*(["']?)(?!data:|https?:|\/\/)([^"')]+)\1\s*\)/.freeze

  # The two families of url() in application.css, and where they live in the
  # asset load path (both under node_modules, which config/initializers/assets.rb
  # puts on the path).
  PREFIXES = {
    'bootstrap/' => 'bootstrap-sass/assets/fonts/bootstrap/',
    'images/' => 'jquery-ui/themes/base/images/'
  }.freeze

  def self.call(input)
    environment = input[:environment]
    links = []
    dependencies = Set.new

    data = input[:data].gsub(URL) do
      quote = Regexp.last_match(1)
      url = Regexp.last_match(2)
      path, suffix = url.split(/(?=[?#])/, 2)
      logical = logical_path(path)
      uri, deps = logical ? environment.resolve(logical) : [nil, []]

      if uri
        dependencies.merge(deps)
        links << uri
        "url(#{quote}#{Rails.application.config.assets.prefix}/#{environment.load(uri).digest_path}#{suffix}#{quote})"
      else
        "url(#{quote}#{url}#{quote})"
      end
    end

    {data: data, links: links, dependencies: dependencies.to_a}
  end

  def self.logical_path(path)
    prefix, replacement = PREFIXES.find { |candidate, _| path.start_with?(candidate) }
    prefix && "#{replacement}#{path[prefix.length..-1]}"
  end
end
