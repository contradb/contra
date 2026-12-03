# Front-end performance comparison

`compare_front_ends.rb` loads the same pages from two running ContraDB builds
and reports page weight plus browser timing for each. It was written to compare
the React rewrite with the legacy AngularJS/jQuery front end, but it works for
any two builds that share a database.

It is a lab harness, not a CI gate: it needs two servers, a logged-in user and
Chrome, and the numbers depend on the host.

## What it records

Per page, with a cold cache:

- gzip transfer size, split into JavaScript, CSS and total
- request count
- FCP and LCP
- `load` and DOMContentLoaded
- total blocking time (long tasks over 50 ms)
- JS heap after a 1.5 s settle, and DOM node count

The browser condition is a mid-range phone: 150 ms RTT, 1.6 Mbps down,
750 kbps up and a 4x CPU throttle. Each page is measured five times and the
median is reported.

## Requirements

- Chrome and chromedriver. Selenium Manager finds the driver; the test image
  used for `js: true` specs works.
- The `selenium-webdriver` gem, already in the bundle.
- Two ContraDB servers on the same seeded database. The default pages use
  `/dances/1`, `/programs/1` and the signed-in `/dialect` page.
- A user that can read those records. Admin is simplest.

## Running it

Start the old and new builds on different ports. For the legacy baseline:

```bash
git worktree add ../contradb-old a87d6d20
cd ../contradb-old
docker build -t contradb-old-web .
docker run -d --name contradb-old \
  --network contradb-frontend_default \
  -e CONTRADB_DATABASE_HOST=db -e RAILS_ENV=development \
  -p 3001:3001 contradb-old-web \
  bin/rails server -b 0.0.0.0 -p 3001
```

Start the new build with `docker compose up -d web` (port 3000), or run it
natively. Both must reach the same PostgreSQL database.

Dev Rails does not gzip assets. To make the transfer sizes comparable to
production, put nginx in front or add a profiling-only initializer to both
containers:

```ruby
# config/initializers/zz_perf_gzip.rb
require 'rack/deflater'
Rails.application.config.middleware.insert_before 0, Rack::Deflater
```

Restart the servers after adding it. Do not commit that initializer; it is a
measurement aid.

Run the harness from a machine or container that can reach both servers and has
Chrome. In Docker, the container needs the compose network and host rules for
the names used in the URLs:

```bash
PERF_OLD_URL=http://old.localhost:3001 \
PERF_NEW_URL=http://new.localhost:3000 \
PERF_HOST_RULES="MAP old.localhost 172.18.0.5, MAP new.localhost 172.18.0.4" \
PERF_EMAIL=you@example.com \
PERF_PASSWORD=your-password \
bundle exec ruby script/perf/compare_front_ends.rb
```

Find the IPs with `docker inspect`; they change when a container is recreated.

The script writes `tmp/perf_result.json` and prints the Markdown tables. Set
`PERF_MARKDOWN_OUT=tmp/perf_result.md` to write the tables to a file as well.

## Environment

| Variable | Default | Meaning |
| --- | --- | --- |
| `PERF_OLD_URL` | `http://localhost:3001` | Legacy build |
| `PERF_NEW_URL` | `http://localhost:3000` | New build |
| `PERF_EMAIL` | required | Login for the editor pages |
| `PERF_PASSWORD` | required | Login for the editor pages |
| `PERF_SKIP_LOGIN` | unset | `1` skips login; only useful for public pages |
| `PERF_HOST_RULES` | unset | Chrome `--host-resolver-rules` value |
| `PERF_REPS` | `5` | Samples per page; the median is reported |
| `PERF_RUNTIME_PAGES` | five rendering pages | Comma-separated labels to time |
| `PERF_OUT` | `tmp/perf_result.json` | Raw JSON output |
| `PERF_MARKDOWN_OUT` | unset | Optional Markdown table output |

`PERF_RUNTIME_PAGES` defaults to `search,dance show,program show,program edit,
figures`. The legacy baseline at `a87d6d20` throws before painting its dance
editor (`sumBeats is not defined`) and dialect page (`dialectIsOneToOne is not
defined`), so timing those pages would make the old build look faster than a
page that actually renders. They are still included in the page-weight table.
Override the list when both builds render every page.

## Reading the output

- **Page weight** is the clearest signal: the legacy build ships one large
  bundle to every page, while the new build loads per-page entrypoints.
- **FCP/LCP** show when content first appears. On a local server most of the
  difference is download and parse time, not scripting.
- **TBT** stays near zero on these small fixture pages. It is still useful when
  testing a large program or a page with many figures.
- **Heap** is the JavaScript heap reported by CDP, not the browser process's
  total memory.

## Caveats

- Chrome only. Safari, Firefox and mobile Safari are not measured here.
- The throttle is synthetic, not a field-data profile.
- The seeded fixture in the comparison is small (a handful of dances, one
  program). It measures framework cost, not large-table rendering.
- Google Fonts are cross-origin and do not expose resource timing sizes, so
  their bytes are excluded. The new app self-hosts PT Sans/PT Serif, so its
  font bytes are included in the new column; add the old app's Google font
  bytes (~78 KB on a page using both families) for a like-for-like total.
- Without gzip the absolute numbers are larger, but the relative comparison is
  still directionally useful.
- Browser timing is noisy. Use the median of at least five runs and compare
  runs on an otherwise idle host.
