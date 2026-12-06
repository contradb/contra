process.env.NODE_ENV = process.env.NODE_ENV || "production"

const environment = require("./environment")

const config = environment.toWebpackConfig()

// Webpacker 4 defaults to `devtool: 'source-map'` in production, which writes
// the full unminified TypeScript/JSX source into public/packs and serves it to
// anyone. Disable it: source maps are an information-disclosure aid and this
// app has no error reporter that needs them. If browser stack traces become
// important, generate maps in a private build and upload them to the error
// reporter instead of serving them from the site.
config.devtool = "none"

module.exports = config
