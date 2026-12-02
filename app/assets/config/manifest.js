// Sprockets only ships what the bundlers produce in app/assets/builds
// (`yarn build`), plus the app images. The JavaScript entrypoints are
// app/javascript/entrypoints/*, and the stylesheet is compiled by dart-sass;
// neither is a Sprockets input any more.
//= link_tree ../images
//= link_tree ../builds .js
//= link_tree ../builds .css
