// Compares pages of this app with the same pages of the running Rails app:
// the text a visitor reads and the links they can follow.
//
//   PAGES=1 npm run parity -- pages
//
// With AS_EMAIL and AS_PASSWORD (and SESSION_SECRET, as the app has it) the
// run is logged in as that user on both sides, so it checks what a user
// sees: their own private dances, the buttons they get, and their dialect
// (set it first on the dialect page, or in the idioms table).
//
// with Rails on RAILS_URL (default http://localhost:3000) and this app on
// NEXT_URL (default http://localhost:3001), both on the same database.
// PATHS narrows the run to a list (PATHS=/help,/dances/12), ONLY to a
// pattern (ONLY='^/programs').
import { writeFileSync } from "node:fs";
import { Parser } from "htmlparser2";
import { sealData } from "iron-session";
import { Pool } from "pg";
import { expect, test } from "vitest";
import { moves } from "@/libfigure";
import { slugifyMove } from "@/lib/moves";

const RAILS = process.env.RAILS_URL ?? "http://localhost:3000";
const NEXT = process.env.NEXT_URL ?? "http://localhost:3001";
const enabled = Boolean(process.env.PAGES);

type Snapshot = { status: number; title: string; text: string; links: string[] };

/** What a visitor gets from a page: words, link targets, title. Markup details don't count. */
function snapshot(path: string, status: number, html: string): Snapshot {
  let title = "";
  let text = "";
  const links: string[] = [];
  const stack: string[] = [];
  let content = 0; // depth inside the page's content, below the navbar
  let skip = 0; // depth inside things a visitor doesn't read: scripts, hidden elements, switch labels
  const parser = new Parser(
    {
      onopentag(name, attrs) {
        stack.push(name);
        const unread =
          name === "script" ||
          name === "style" ||
          /display:\s*none/.test(attrs.style ?? "") ||
          /(^| )toggle( |$)/.test(attrs.class ?? "");
        if (skip > 0 || unread) skip++;
        const isContent = /-content\b/.test(attrs.class ?? "");
        if (content > 0 || isContent) content++;
        // Rails makes "Delete" a link that sends a DELETE; this app makes it a button.
        const followable = !attrs["data-method"];
        if (content > 0 && followable && name === "a" && attrs.href && !attrs.href.startsWith("mailto:")) {
          // "#here" and "/this/page#here" are the same link, and %7E is "~"
          links.push((attrs.href.startsWith("#") ? path + attrs.href : attrs.href).replaceAll("%7E", "~"));
        }
        if (content > 0 && /^(p|div|br|tr|li|h\d|td|th|dt|dd)$/.test(name)) text += " ";
      },
      ontext(chunk) {
        if (stack.at(-1) === "title") title += chunk;
        else if (content > 0 && skip === 0) text += chunk;
      },
      onclosetag(name) {
        stack.pop();
        if (skip > 0) skip--;
        if (content > 0) content--;
        if (/^(p|div|tr|li|h\d|td|th|dt|dd)$/.test(name)) text += " ";
      },
    },
    { decodeEntities: true },
  );
  parser.write(html);
  parser.end();
  return { status, title: title.trim(), text: text.replace(/\s+/g, " ").trim(), links };
}

type Cookies = { rails: string; next: string };

/** Log in to the Rails app through its form, and start this app's session by hand. */
async function login(pool: Pool, email: string, password: string): Promise<Cookies> {
  const jar = (response: Response) =>
    response.headers
      .getSetCookie()
      .map((cookie) => cookie.split(";")[0])
      .join("; ");

  const form = await fetch(`${RAILS}/users/sign_in`);
  const token = /name="authenticity_token" value="([^"]+)"/.exec(await form.text())?.[1];
  if (!token) throw new Error("no authenticity token on the Rails login page");
  const posted = await fetch(`${RAILS}/users/sign_in`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", cookie: jar(form) },
    body: new URLSearchParams({ authenticity_token: token, "user[email]": email, "user[password]": password }),
  });
  const railsCookie = jar(posted);
  const check = await fetch(`${RAILS}/dialect`, { redirect: "manual", headers: { cookie: railsCookie } });
  if (check.status !== 200) throw new Error(`Rails would not log ${email} in (${check.status})`);

  const { rows } = await pool.query("select id, encrypted_password from users where email = $1", [email]);
  if (!rows[0]) throw new Error(`no user ${email}`);
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is needed to log in to this app");
  const sealed = await sealData({ userId: rows[0].id, salt: String(rows[0].encrypted_password).slice(0, 29) }, { password: secret });
  const nextCookie = `contradb_session=${sealed}`;
  const nextCheck = await fetch(`${NEXT}/dialect`, { redirect: "manual", headers: { cookie: nextCookie } });
  if (nextCheck.status !== 200) throw new Error(`this app would not log ${email} in (${nextCheck.status})`);
  return { rails: railsCookie, next: nextCookie };
}

async function fetchSnapshot(base: string, path: string, cookie = ""): Promise<Snapshot> {
  // A development server now and then drops a connection; ask again.
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(base + path, { redirect: "manual", headers: cookie ? { cookie } : {} });
      return snapshot(path, response.status, await response.text());
    } catch (error) {
      if (attempt === 4) throw error;
      await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
    }
  }
}

/** Users who have made something, and a few who haven't. Most accounts are empty. */
async function userIdsWorthChecking(pool: Pool): Promise<number[]> {
  const { rows } = await pool.query(`
    (select id from users u
      where exists (select 1 from dances d where d.user_id = u.id)
         or exists (select 1 from programs p where p.user_id = u.id))
    union
    (select id from users order by id limit 50)
    order by id`);
  return rows.map((row) => row.id as number);
}

async function allPaths(): Promise<string[]> {
  if (process.env.PATHS) return process.env.PATHS.split(",");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const ids = async (table: string) =>
    (await pool.query(`select id from ${table} order by id`)).rows.map((row) => row.id as number);
  const slugs = moves().map(slugifyMove);
  const paths = [
    "/help",
    "/choreographers",
    "/users",
    "/programs",
    "/figures",
    ...slugs.map((slug) => `/figures/${slug}`),
    ...(await ids("choreographers")).map((id) => `/choreographers/${id}`),
    ...(await ids("programs")).map((id) => `/programs/${id}`),
    ...(await userIdsWorthChecking(pool)).map((id) => `/users/${id}`),
    ...(await ids("dances")).map((id) => `/dances/${id}`),
    ...(process.env.AS_EMAIL ? ["/users/edit"] : []),
  ].filter((path) => !process.env.ONLY || new RegExp(process.env.ONLY).test(path));
  await pool.end();
  return paths;
}

test.skipIf(!enabled)("pages read the same as the Rails app's", async () => {
  const paths = await allPaths();
  let cookies: Cookies = { rails: "", next: "" };
  if (process.env.AS_EMAIL) {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    cookies = await login(pool, process.env.AS_EMAIL, process.env.AS_PASSWORD ?? "");
    await pool.end();
  }
  const mismatches: string[] = [];
  const queue = [...paths];
  const worker = async () => {
    for (let path = queue.shift(); path; path = queue.shift()) {
      const [rails, next] = await Promise.all([fetchSnapshot(RAILS, path, cookies.rails), fetchSnapshot(NEXT, path, cookies.next)]);
      // A redirect is a redirect, and an error an error; the two apps word
      // those differently.
      const kind = (status: number) => (status >= 300 ? Math.floor(status / 100) : status);
      if (kind(rails.status) !== 200 || kind(next.status) !== 200) {
        if (kind(rails.status) !== kind(next.status)) {
          mismatches.push(`${path} status\n  rails: ${rails.status}\n  next:  ${next.status}`);
        }
        continue;
      }
      for (const key of ["title", "text", "links"] as const) {
        const r = JSON.stringify(rails[key]);
        const n = JSON.stringify(next[key]);
        if (r !== n) mismatches.push(`${path} ${key}\n  rails: ${r}\n  next:  ${n}`);
      }
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  console.log(JSON.stringify({ pages: paths.length, mismatches: mismatches.length }));
  if (process.env.PARITY_REPORT) writeFileSync(process.env.PARITY_REPORT, mismatches.join("\n\n"));
  expect(mismatches.length).toBe(0);
}, 3_600_000);
