"use client";

/**
 * What a visitor sees when even the site's layout breaks, say because the
 * database is down. It stands alone: no navbar, no stylesheets.
 */
export default function GlobalError() {
  return (
    <html lang="en">
      <head>
        <title>Something went wrong | Contra</title>
        <meta name="viewport" content="width=device-width,initial-scale=1" />
      </head>
      <body style={{ fontFamily: "sans-serif", textAlign: "center", margin: "4em auto 0", maxWidth: "33em", padding: "0 1em" }}>
        <h1 style={{ fontSize: "100%" }}>We&apos;re sorry, but something went wrong.</h1>
        <p>
          {/* a plain link on purpose: the router may be what broke */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          Please try again in a little while. <a href="/">ContraDB</a>
        </p>
      </body>
    </html>
  );
}
