// Sprockets only ships what the bundlers produce in app/assets/builds
// (`yarn build`), plus the vendored visual assets. The stylesheet is the
// frozen compiled artifact in app/assets/stylesheets/application.css.
//= link_tree ../images
//= link_tree ../fonts
//= link_tree ../builds .js
//= link application.css
//= link fonts.css
//= link app.css
