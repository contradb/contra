# ContraDB on Next.js

This directory is the Next.js port of ContraDB. The Rails app in the parent
directory still works, and both apps read and write the same Postgres
database, so they can run side by side while the port is checked.

Everything a visitor can do is ported: browsing and searching dances,
programs, choreographers, figures and users; logging in, signing up and
resetting passwords; the dance, program and dialect editors; account
settings, and the 404 and 500 pages. Still to do: deployment, and retiring
the Rails code (see [What's left](#whats-left)).

## Setup

Use the Node version in `.nvmrc`, then:

```
docker start contra-postgres # suggested way to run postgres on desktop
npm install
cp .env.example .env.local   # then edit; the comments say what each setting is
npm run dev -- --port 3001   # Rails keeps port 3000
```

If `npm run dev` dies with `Cannot find module 'node:events'`, you're on an
old Node (the Rails app's `.nvmrc` in the parent directory asks for 14, and
direnv's `use node` applies it in here too). Check with `node --version`, then
`nvm use` in this directory, or put a `web/.envrc` with `source_up` and
`use node` in it and run `direnv allow` there, so that `web/.nvmrc` wins.
`npm install` refuses to run on a Node that is too old.

`DATABASE_URL` is the same database Rails uses (percent-encode the password:
`+` is `%2B`). Every setting in `.env.example` is required, in development
too, and `npm run dev` and `npm start` refuse to run until `npm run
check-env` is satisfied. Settings you don't use can be empty. With
`MAIL_TO_CONSOLE=true`, emails (password resets) are printed to the server's
console instead of sent.

## How it's put together

- **Pages** are in `src/app`, one directory per route, named as the Rails
  controllers were (`/dances`, `/programs`, `/users/sign_in`, ...) so that
  existing links keep working. Every page is rendered per request, because
  who is logged in changes what it says: their dialect renames moves and
  dancers.
- **Changes** (saving a dance, deleting a program, ...) are server actions in
  an `actions.ts` next to the page. Each one checks who is asking before it
  touches anything. A visitor who isn't allowed is sent to `/denied`, which
  tells them why, and sends them to log in first if that might help.
- **The database** is described in `src/db/schema.ts` and queried with
  Drizzle. Nothing here creates or migrates tables: Rails migrations still own
  the schema, and this app has to read what they produce. Passwords are the
  bcrypt hashes Devise stored, so existing passwords work.
- **Login** is an encrypted cookie (`iron-session`, `src/lib/session.ts`). A
  session ends when its user changes their password.
- **Flash messages** ("Dance was successfully created.") travel in a cookie,
  and `FlashMessages` shows them.
- **libfigure** (`src/libfigure`) is the code that understands contra
  figures, dialects and the figure editor's rules. It is a plain ES module
  that runs on the server and in the browser. Import it only from
  `@/libfigure`. There is still a separate copy in `app/javascript` for Rails;
  until Rails is retired a change to the figures has to be made in both, and
  the libfigure parity check (below) tells you if they've drifted.
- **Dialects**: dances are stored in ContraDB's own terms and shown in the
  viewer's dialect (`src/lib/user-dialect.ts`, `src/lib/dialect.ts`). What a
  user types in an editor is turned back into ContraDB's terms before it is
  saved.
- **Markdown** in notes and preambles is rendered and then sanitized
  (`src/lib/markdown.ts`), so only formatting survives.
- **Search** is the React search page in `src/search`, talking to
  `POST /api/v1/dances` (`src/lib/search`).
- **Errors**: `not-found.tsx` and `error.tsx` show the Rails app's 404 and
  500 wording inside the site's layout; `global-error.tsx` is the bare page for
  when the layout itself breaks, say because the database is down. Next sends
  the right status (404, 500), but for a page that calls `notFound()` the
  document is an empty shell that the browser fills in, so someone with
  JavaScript off sees nothing. An id too big for the database is a 404, not an
  error (`src/lib/ids.ts`).
- **Settings** come from the environment, and only through `getEnv("NAME")`
  (`src/env`). A name must first be registered, with a docstring, by a
  `defineEnv` in `src/env/definitions.mts`; `getEnv` on anything else kills
  the process, and ESLint forbids `process.env` outside `src/env/core.mts`.
  `scripts/check-env.mjs` loads the definitions and refuses to let the server
  start if the environment lacks any of them. Nothing branches on `NODE_ENV`:
  a behavior that differs between development and production gets its own
  setting (`SESSION_COOKIE_SECURE`, `MAIL_TO_CONSOLE`). To add a setting:
  `defineEnv` it, add it to `.env.example` (a test checks) and to the phony
  values in `vitest.config.mts`.
- **Styles** are the Rails app's Sass, in `src/styles`, with Bootstrap 3.
  Bootstrap's JavaScript is not loaded; the few things that needed it
  (dropdowns, the gyre dialog, toggles) are React.

## Checks

```
npm test          # unit and component tests
npm run lint
npm run build
npx tsc --noEmit
```

After adding or renaming a route, `npx next typegen` refreshes the types the
pages' `PageProps<...>` come from.

### The Rails feature specs, run against this app

The Capybara specs in `spec/features` describe what the site does, and they
don't care what serves it. To run them against this app, build it and start it
on the test database, then point the specs at it:

```
# in web/: a production build, serving the test database on port 3003
npm run build
DATABASE_URL=postgres://USER:PASSWORD@localhost:5432/contratest npx next start -p 3003

# in the repo root
APP_HOST=http://localhost:3003 bin/rspec spec/features
```

Create the test database as the root README says (`RAILS_ENV=test bin/rails
db:create db:schema:load`). With `APP_HOST` set the specs don't start Rails'
own server, and empty the database's tables after every example rather than
rolling back a transaction, since another server couldn't see uncommitted rows.
That makes them safe only against a test database. Two specs in
`spec/features/programs/edit_spec.rb` are skipped under Rails because they
check behaviour only this app has.

### Parity checks against the Rails app

`scripts/parity` holds checks that the port says what Rails says, using real
data. They are skipped unless asked for, and `npm run parity -- NAME` runs one.
Some read from Rails' output (which holds real dance text: keep it out of git
and off the internet).

| Check | What it compares | How |
| --- | --- | --- |
| `libfigure` | what both copies of libfigure say about every dance | `bin/rails runner web/scripts/parity/dump_libfigure.rb OUT.json`, then `LIBFIGURE_DUMP=OUT.json npm run parity` |
| `markdown` | how every note and preamble renders | `dump_markdown.rb` the same way, with `MARKDOWN_DUMP` |
| `pages` | the words, links and title of every page | `PAGES=1 npm run parity -- pages`, with Rails on port 3000 and this app on 3001, on one database |
| `search` | the answers to a battery of searches | `SEARCH=1 npm run parity -- search`, set up like `pages` |
| `dance-editor` | every dance goes through the editor and comes out unchanged | `DANCE_EDITOR=1 DATABASE_URL=... npm run parity -- dance-editor` |
| `program-editor` | the same for every program | `PROGRAM_EDITOR=1 DATABASE_URL=... npm run parity -- program-editor` |

The `pages` check can also log in. With `AS_EMAIL`, `AS_PASSWORD` and
`SESSION_SECRET` set it does so on both apps, so it sees private dances, an
owner's buttons, and that user's dialect. Set up the dialect first, on the
dialect page or in the `idioms` table. `PATHS=/help,/dances/12` narrows it to
some pages and `ONLY='^/programs'` to a pattern. `PARITY_REPORT=FILE` saves the
differences.

Differences that remain are known. Some are Rails bugs (a literal `&amp;` in
some figure examples; markdown eating underscores in URLs; a 500 on dances
whose owner is missing from the data) and some are deliberate (below).

## Where this app deliberately differs from Rails

- Notes and preambles can't carry scripts: Rails let them through (stored XSS).
- Changing notification settings changes only your own. In Rails, any user
  could change another's.
- Copying a dance you can't read is refused. Rails would copy a private
  dance's text.
- Deleting a dance that is in a program is refused by the database, as in
  Rails. A program holding a dance its viewer can't see shows "(a dance you
  can't see, #N)" in its place.
- The program editor drops rows with neither a dance nor text when saving,
  keeps its rows when a save fails, and its "move down" doesn't reverse the
  neighbours of ticked rows. New programs still start with three blank rows.
- `/old-search` is gone, and so is the Rails code behind it.
- The "Delete" buttons are buttons; in Rails they were links.
- On a phone, wide tables scroll sideways instead of widening the page.

## What's left

- Deployment. The GitHub Action `.github/workflows/nextjs.yml` tests, builds and
  packs the app into `contradb-<sha>.tar.gz` (an artifact of each run;
  tag `release-YYYY-MM-DD` plus an optional `-kebab-label` to attach it to a
  release, and its name then carries the date and label too). Unpack it,
  set the environment from `.env.example`, and run
  `node scripts/check-env.mjs && node server.js` (`PORT` and `HOSTNAME`
  choose where it listens) on the Node version in `.nvmrc`.
  `npm run build` then `scripts/make-build-tarball` makes the same tarball
  locally.

  Warning: at time of writing, the Terraform in `../terraform` and the wiki
  are not about deploying this stack. Don't deploy this, or point it at
  production data, without the project owner's say-so.
- Replacing the Capybara specs with browser tests that need no Ruby, and
  deleting the Rails and AngularJS code, once this app has taken over.

## Dev Notes

Don't look at NODE_ENV environment variable. If you want different behavior 
you have to name an environment variable for the changed behavior you want. 