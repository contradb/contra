# Frozen legacy visual layer

`app/assets/stylesheets/application.css` is the compiled stylesheet from before
the front-end rewrite. It is intentionally frozen so the old UI keeps rendering
exactly while the JavaScript (AngularJS, jQuery, Bootstrap plugins) is gone.

- The SCSS sources that produced it are archived in `stylesheets/` for reference
  only; nothing under `app/assets/stylesheets` compiles Sass any more.
- The stylesheet vendors the Bootstrap 3, bootstrap-toggle, jQuery UI and
  angucomplete rules. The glyphicon fonts are in `app/assets/fonts/bootstrap/`
  and the jQuery UI theme images are in `app/assets/images/jquery-ui/`.
- `lib/bundle_asset_url_processor.rb` rewrites the plain `url()` references to
  digested asset paths, and `app/assets/config/manifest.js` links the stylesheet
  and the vendored files.
- Do not regenerate or restyle this file as part of a normal change. A visual
  change is a separate decision and needs its own review.

The replacement behaviour lives in `app/javascript/ui/` and the per-page
entrypoints under `app/javascript/entrypoints/`.
