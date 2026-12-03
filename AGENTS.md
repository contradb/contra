# AGENTS.md

ContraDB is a Rails app for finding, writing, and sharing contra dances. Users
manage dances (figures + figures_json), programs, dialects, and tags; visitors
search a dance database. Production is [contradb.com](https://contradb.com).

Read these first when relevant:

- `README.md` — setup, Docker, testing, history
- `doc/search.md` — the advanced search operator language
- `smoke-tests/README.md` — manual QA checklist (partly automated, see below)
- `terraform/README.md` — production deployment on AWS

## Stack (pinned on purpose)

| Piece | Version |
| --- | --- |
| Ruby | 4.0.10 (`.ruby-version`, `.tool-versions`); CI matrix also runs 3.4.13 |
| Rails | 8.1.4.1 |
| Node | 26.14.0 (`.nvmrc`) |
| Yarn | 1.22.x |
| Build | esbuild 0.28 (`yarn build`) |
| PostgreSQL | 12 in Docker, 11.6 in CI |
| React | 19.3 + TanStack Table 9 + TypeScript 7 |
| Visual layer | frozen compiled Bootstrap 3 CSS in `app/assets/stylesheets/application.css` |

**Do not bump Ruby, Node, Rails, or the bundler casually.** Ruby 4.0 needs the
trixie-era toolchain (Debian 13: `gcc`/`g++`, libpq headers) and the current
native gems (`pg 1.6`, `mini_racer`/`libv8-node`, `ffi 1.17`), and
the esbuild/@swc native binaries are tied to the Node major. Ruby 4.0 also drops
several gems from its default set (`ostruct`, `observer`, `csv`, `mutex_m`, and
more), so under `bundle exec` a `require` of one that is not in the lockfile is a
hard `LoadError` where 3.4 merely warned: declare it in the Gemfile instead.
Update dependencies as a deliberate project, with the full suite (including
browser specs) as the safety net.

## Running it

### Docker (recommended on Windows)

```bash
docker compose up --build        # web on :3000 + postgres:12
docker compose logs -f web
docker compose down              # data persists in named volumes
docker compose down -v           # wipes DB and uploads
```

The image bakes the code in (`Dockerfile`), so rebuild after editing. The
entrypoint (`docker-entrypoint.sh`) waits for Postgres, creates/migrates the
development DB, seeds the `unknown` choreographer and `verified` tag, and starts
Puma on `0.0.0.0:3000`.

The image runs as the non-root `contra` user, and `config/database.yml` has no
username, so the Postgres role must match `contra`. It also hard-codes the
development/test password (see `docker-compose.yml`).

Native Windows is not supported: `libv8-node` has no Windows binary.
Use Docker/WSL2 or Linux/macOS.

### Native / CI-style

Install Ruby 4.0.10, Node 26.14.0, Yarn, PostgreSQL 12, and build tools
(`gcc`, `g++`, `make`, `libpq-dev`). Then:

```bash
bundle install
yarn install --check-files
yarn build                        # esbuild bundles
export CONTRADB_DATABASE_HOST=localhost   # when Postgres is reached over TCP
bin/rails db:create db:schema:load db:seed
bin/rails s
# optional, separate terminal while editing JS:
yarn watch:js
```

Sprockets serves `app/assets/builds`; nothing is compiled on demand, so run
`yarn build` after checking out and after editing `app/javascript/`. The
stylesheet is the frozen visual layer in `app/assets/stylesheets/application.css`.
Production precompiles assets from the same directories.

## Commands

```bash
bin/rails s                       # :3000
bin/rails console
yarn build                        # esbuild: search_page + ui + per-page entrypoints
yarn watch:js                     # esbuild --watch, separate terminal, optional
yarn typecheck                    # tsc --noEmit
bin/rspec                         # Ruby suite
bin/rspec spec/models/dance_spec.rb:12
bin/rspec --tag smoke             # critical paths only
yarn test                         # Jest (jsdom, no browser)
yarn test spec/javascript/use-filter.spec.ts
COVERAGE=true bin/rspec spec      # full suite only; writes coverage/index.html
```

`COVERAGE=true` enforces an 85% line minimum (currently ~91.6%). Do not use it
for a subset of specs.

## One JavaScript world

All client code is React/TypeScript (or small dependency-free TypeScript
modules) under `app/javascript/`, built by esbuild. `entrypoints/ui.js` is
loaded on every page and provides the shared Bootstrap 3 behaviour replacements
(collapse, dropdown, modal, tabs, tooltip, toggle) and Rails UJS
(`data-method`/`data-confirm`). Page entrypoints are `search_page.tsx`,
`dance_editor.tsx`, `program_editor.tsx`, `dialect.tsx` and `dance_show.ts`.

The visual layer is frozen: `app/assets/stylesheets/application.css` is the
pre-rewrite compiled stylesheet (Bootstrap 3, bootstrap-toggle, jQuery UI and
angucomplete rules), and its source modules are archived in
`doc/legacy-front-end/stylesheets/`. Do not regenerate or restyle it for a UI
change; add classes to the new markup only when the frozen CSS already defines
them. The glyphicon fonts and jQuery UI images are vendored under
`app/assets/fonts/` and `app/assets/images/jquery-ui/`.

There is a `#dialect-json`-style JSON handoff from Rails to each React root;
no inline executable JavaScript is used.

### libfigure is shared with Ruby

`app/javascript/libfigure/*.js` is the figure engine used by React **and** by
Rails via `lib/jslibfigure.rb`, which strips imports and evaluates the files in
`mini_racer` (V8 via `libv8-node`). Server-side figure rendering therefore
depends on `mini_racer`.

- Edit `app/javascript/libfigure/*.js`.
- There is no generated copy any more: the legacy entrypoint imports the ESM
  files directly, and the deleted `libfigure:compile` rake task used to produce
  `app/assets/javascripts/libfigure/*.es6` for Sprockets.
- Keep the imports one line and the exports `export function`/`export const`:
  `JSLibFigure.strip_import_and_export` is two regexes, and `spec/lib/jslibfigure_spec.rb`
  is what proves the mini_racer path still evaluates.

## Code map

| Path | What lives there |
| --- | --- |
| `app/models/dance.rb` | figures JSON, publish/readability rules, dialect rewriting |
| `app/models/choreographer.rb` | id 1 is the `unknown` sentinel; destroy reattributes dances |
| `app/models/program.rb`, `activity.rb` | ordered program activities (dance or text) |
| `app/models/tag.rb`, `dut.rb` | tags and the dance/user/tag join; drives verification UI |
| `app/models/user.rb`, `models/idiom/` | Devise user, dialect idioms (STI Move/Dancer) |
| `app/controllers/dances_controller.rb` | CRUD, search endpoint, dialect-safe params |
| `app/controllers/welcome_controller.rb` | search page bootstrap (`@dialect_json`, tags) |
| `app/controllers/api/v1/dances_controller.rb` | JSON search API (`POST /api/v1/dances`) |
| `lib/filter_dances.rb` | search filtering + result JSON |
| `lib/search_match.rb`, `sort_parser.rb` | match patches and sort parsing |
| `lib/jslibfigure.rb` | Ruby ↔ libfigure bridge via MiniRacer |
| `lib/dialect_reverser.rb` | user dialect → canonical text |
| `lib/email_vault.rb` | credential lookup with dev/test fallback |
| `doc/search.md` | search operator semantics |

Key relationships:

- `Dance belongs_to :user, :choreographer`; `has_many :duts` → `:tags`.
- `publish` is the enum `off` (private), `sketchbook`, `all` (shared).
  `Dance#readable?` and `#searchable?` encode the visibility rules; admins see
  everything, owners see their own private dances.
- `Choreographer` id 1 is `unknown`. `db/seeds.rb` creates it first; do not
  casually delete it. Destroying a choreographer moves every dance to id 1.
- `Program` activities are indexed from 0 with no gaps in normal use;
  `activity_integrity?` checks that.
- `Dut` is unique on `(dance, user, tag)`.
- The first user created through the site becomes an admin
  (`Users::RegistrationsController`).
- `Tag` `verified` and its wording are mirrored in `db/seeds.rb`,
  `spec/factories/tags.rb`, and the search UI.

## Search: the important subsystem

The search filter is a nested JSON array (`Filter` in
`app/javascript/filter.ts`). Operators are documented in `doc/search.md`
(`figure`, `formation`, `and`, `or`, `no`, `not`, `count`, `then`, `&`, ...).

- Ruby implementation: `FilterDances.filter_dances` + `SearchMatch` +
  `SortParser`.
- React construction: `use-filter.ts` → `ez-query-helpers.ts` → `filter.ts`.
- API: `POST /api/v1/dances` with `filter`, `count`, `offset`, `sort_by`.
- If you change operator behavior, update:
  - `lib/filter_dances.rb`
  - `spec/lib/filter_dances_spec.rb` and/or `spec/lib/search_match_spec.rb`
  - `doc/search.md`
  - the JS editor/query helpers and their specs if the UI changes.

## Testing

RSpec lives in `spec/`; factories use **FactoryBot** (`factory_bot_rails`). The
suite is transactional; the test DB is created with
`RAILS_ENV=test bin/rails db:create db:schema:load` and is **not seeded** — tests
create their own data (including the id-1 choreographer when needed).

| Area | Location |
| --- | --- |
| Models | `spec/models` |
| Domain logic | `spec/lib` (filtering, figures, sorting, dialect) |
| Controllers | `spec/controllers` |
| End-to-end / Capybara | `spec/features` |
| Request/routing/views | `spec/requests`, `spec/routing`, `spec/views` |
| JS/TS (Jest) | `spec/javascript` |

- Feature specs tagged `js: true` drive headless Chrome via Selenium
  (`spec/rails_helper.rb`). They need Chrome + chromedriver; the Docker `web`
  image does not include them. Run those in CI or on a host with Chrome.
- `spec/features/smoke_spec.rb` is the fast critical-path suite, tagged
  `:smoke`. Keep it small and non-JS.
- Browser specs are expected to be deterministic. Prefer explicit Capybara
  waits and fix races rather than adding retries.
- CI (`.github/workflows/test.yml`) runs `yarn test`, `yarn build`, and the full
  RSpec suite with `COVERAGE=true`.

### Running Ruby tests in Docker

The image deliberately excludes `spec/`, so mount it. The service env points at
the `db` service; run as `contra` via `PGUSER` (or as the `contra` user):

```bash
docker compose up -d db
docker compose run --rm --no-deps --user root \
  -v "$PWD/spec:/app/spec" \
  --entrypoint /bin/bash web \
  -lc "cd /app && PGUSER=contra RAILS_ENV=test bin/rails db:create db:schema:load"
docker compose run --rm --no-deps --user root \
  -v "$PWD/spec:/app/spec" \
  --entrypoint /bin/bash web \
  -lc "cd /app && PGUSER=contra RAILS_ENV=test bundle exec rspec spec"
```

The image already contains `app/assets/builds` from its `yarn build`, so the
test pack compile step is gone; if you mount `app/`, run `yarn build` first.

(On PowerShell, use `${PWD}` instead of `$PWD`.) Rebuild the image first if app
code changed, or mount `app/` as well.

### Long Docker commands: stream, don't poll

A build or `bundle install` can run for minutes. Start it in the background (the
shell returns at once with an output-file path and notifies on completion), read
that file while it runs, and give foreground commands a long timeout. Do not
loop on `docker ps` / `docker images` to detect completion.

Three things make Docker look silent, and all three are avoidable:

| Symptom | Cause | Fix |
| --- | --- | --- |
| no output until the command exits | `\| Select-Object -Last N` or `\| tail -n N` buffers the whole stream | drop the filter, or redirect to a file and read it |
| `bash -c 'echo "step 1"; ...'` prints `step` | single quotes are not preserved through PowerShell to `docker` | double-quote and escape `$` (``"for i in 1 2 3; do echo `$i; done"``), or bind-mount a script (`-v "${PWD}/x.sh:/x.sh"`, `sh /x.sh`) |
| a build prints nothing for minutes | BuildKit output for a cache-missing step, or `-q` | `docker build --progress=plain`; never `-q` while watching |

Prefer `docker compose run --rm` over rebuilding an image per command, and keep
`BUNDLE_PATH` on a named volume so reruns take seconds.

### Docker Desktop will not start (Windows)

`Error response from daemon: Docker Desktop is unable to start`, many stale
`Docker Desktop` / `com.docker.backend` processes, `HTTP 503` on `_ping`, and
`/run/guest-services/socketforwarder-receive-fds.sock: does not exist yet` in
`%LOCALAPPDATA%\Docker\log\host\com.docker.backend.exe.log` mean a wedged stack,
usually after the host disk filled (`ENOSPC` in
`%LOCALAPPDATA%\Docker\log\host\electron-*.log`). Restarting the distro alone is
not enough: the engine data disk (`docker_data.vhdx`) never re-attaches. Reset
the WSL utility VM instead; this needs no logout:

```powershell
docker desktop stop
wsl --shutdown      # stops other distros too; they restart on next use
Start-Process "$env:LOCALAPPDATA\Programs\DockerDesktop\Docker Desktop.exe"
```

The app lives at `%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe`, not
under `C:\Program Files`. Confirm recovery with `docker ps -a` and a
`rspec --tag smoke` run, not just `docker info` (it answers before the engine is
ready). `docker_data.vhdx` grows dynamically (~18 GB once this repo's images and
build cache are present), and this daemon is often shared with other projects,
so prune only what you created.

## Conventions

- Match the surrounding style; this is a long-lived Rails app, not a greenfield.
- Commit messages are short and lowercase (e.g. `fix probable bug in search ...`).
- Ruby: `FactoryBot` in specs; `Arel.sql` for `lower(...)` ordering; enums with
  `_prefix` where present.
- JS/TS: Prettier 3 is a devDependency (`yarn prettier`), configured for **no
  semicolons** and `trailingComma: es5`; TypeScript 7 is strict; React function
  components/hooks live in `app/javascript`. There is no lint step: ESLint and
  `eslint-loader` were webpack-only and went with it, and the table is TanStack
  Table 9.
- Prefer model/request/controller specs for logic. Add JS tests for hooks and
  pure components. Reserve `js: true` for behavior that truly needs a browser.
- New search behavior needs a `filter_dances` spec and a `doc/search.md` update.
- Coverage must stay above the gate; run the full suite.

## Gotchas / traps

- **CSP is enforced:** `script-src` is `'self'` plus a per-request nonce, so
  inline event handlers (`onclick=`) and inline `<script>` blocks are blocked.
  Put behavior in a TypeScript entrypoint and bind with `addEventListener`.
  `style-src` still allows `'unsafe-inline'` for React style props and the
  figures link cloud's computed sizes; prefer a class for new static styles.
  Set `CSP_REPORT_ONLY=1` to try a change without enforcing it.
- **Fonts are self-hosted:** PT Sans and PT Serif live in
  `app/assets/fonts/pt/` and are declared in
  `app/assets/stylesheets/fonts.css.erb`. Do not add the Google Fonts link
  back; `font-src` is `'self'`.
- **CRLF:** Windows checkouts give `bin/*` CRLF, which breaks Linux shebangs
  (`ruby\r`). The Dockerfile strips `\r` from `bin/*` and the entrypoint in the
  image. If you add a script, use LF.
- **Postgres auth:** `config/database.yml` sets no username and hard-codes the
  password. The role is the process user (OS user, or `PGUSER`). Set
  `CONTRADB_DATABASE_HOST=localhost` (or `db` in compose) for TCP.
- **No `master.key`** in dev/test: credentials are empty, `EmailVault` returns a
  dummy address, and outbound mail cannot work. Production requires the master
  key / `RAILS_MASTER_KEY` and the Gmail SMTP credentials.
- **Devise secret key:** `config/initializers/devise.rb` documents that the
  secret is not functional by default; production resets are manual.
- **Dev is strict:** `action_on_unpermitted_parameters = :raise`. Strong
  parameters must be updated when adding form fields.
- **Generated files:** `app/assets/builds` (the esbuild JS; `yarn build`),
  `public/assets`, `coverage/`, `spec/examples.txt`, and `log/` are
  generated/ignored. The CSS bundle is not generated any more.
- **Docker image excludes** `spec/`, `terraform/`, `smoke-tests/`, `mockup/`,
  and `config/master.key`.
- **Test DB:** do not run `db:seed` against it; tests create their own rows.
- **Sentinel:** choreographer id 1 is `unknown`. Preserve it when changing
  associations, seeds, or destruction callbacks.
- **API CSRF:** `Api::V1::DancesController` skips CSRF intentionally.
- **Node tooling:** use `yarn install --check-files` for the lockfile and
  `yarn build` to compile. Sprockets only serves `app/assets/builds`, so pages
  need `yarn build` to have run (the Docker image and CI both do it). There is
  no dev server; `yarn watch:js` replaces it with a browser refresh.
- **Sprockets serves the frozen layer:** `app/assets/builds` is prepended to
  `config.assets.paths` for the esbuild JS bundles; `application.css` is the
  tracked file in `app/assets/stylesheets`. `app/assets/config/manifest.js`
  links that one file and the vendored fonts/images. There is no Sass source
  under `app/assets/stylesheets` and no CSS compressor
  (`config.assets.css_compressor = nil`).
- **Deployment helper:** `bin/with-provisioned-env` sources `../../rails-env.sh`
  from outside the repo; it is for provisioned production hosts.

## Deployment (brief)

`terraform/` + Packer provision an AWS EC2 instance with nginx, Puma, and
PostgreSQL; see `terraform/README.md` and `REDEPLOY.md`. Production expects
`CONTRADB_DOMAIN`, a master key, and a Redis URL (Action Cable). Active Storage
uses local disk (`storage/`). The production Puma config binds a Unix socket.
`bin/rails assets:precompile` runs `yarn build` first (it used to be Webpacker's
hook), so the deploy needs Node 26 and a writable `app/assets/builds`.
