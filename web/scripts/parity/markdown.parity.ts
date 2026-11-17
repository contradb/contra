// Compares this app's markdown rendering with the Rails app's.
//
//   bin/rails runner web/scripts/parity/dump_markdown.rb /somewhere/md.json
//   cd web && MARKDOWN_DUMP=/somewhere/md.json npm run parity
import { readFileSync, writeFileSync } from "node:fs";
import { Parser } from "htmlparser2";
import { expect, test } from "vitest";
import { defaultDialect, lingoLineWords, stringInDialect } from "@/libfigure";
import { renderMarkdown, renderMarkdownHtmlOk, renderMarkdownInlineNoLinks } from "@/lib/markdown";

const dumpPath = process.env.MARKDOWN_DUMP;

/** HTML as a list of tags and words, so that spacing and quoting don't matter. */
function tokens(html: string): string[] {
  const out: string[] = [];
  let text = "";
  const flushText = () => {
    out.push(...text.split(/\s+/).filter(Boolean));
    text = "";
  };
  const parser = new Parser(
    {
      onopentag(name, attrs) {
        flushText();
        // "~" and "%7E" are the same URL character
        if (attrs.href) attrs.href = attrs.href.replaceAll("%7E", "~");
        const attributes = Object.keys(attrs).sort().map((k) => ` ${k}=${JSON.stringify(attrs[k])}`).join("");
        out.push(`<${name}${attributes}>`);
      },
      ontext(chunk) {
        text += chunk;
      },
      onclosetag(name) {
        flushText();
        if (name !== "br" && name !== "hr") out.push(`</${name}>`);
      },
    },
    { decodeEntities: true },
  );
  parser.write(html);
  parser.end();
  flushText();
  return out;
}

// Against the November 2026 copy of the production data, 32 of 9,203 texts
// render differently, all of them places where the old renderer was doing
// something odd: linking half of a URL glued to the word before it, reading
// a footnote's "*" as the start of italics, <br>s between raw <li> tags.
// Set PARITY_REPORT to a file path to see them.
const ACCEPTED_DIFFERENCES = 32;

type Entry = { where: string; text: string; html: string; inline_no_links_html?: string };

test.skipIf(!dumpPath)("markdown renders as it did in the Rails app", () => {
  const dump = JSON.parse(readFileSync(dumpPath as string, "utf8"));
  const mismatches: string[] = [];
  let checked = 0;
  const compare = (where: string, text: string, rails: string, ours: string) => {
    checked++;
    // ***both*** nests as <strong><em> in one renderer and <em><strong> in the other
    const emphasisOrder = (s: string) => s.replaceAll("<strong> <em>", "<em> <strong>").replaceAll("</em> </strong>", "</strong> </em>");
    const r = emphasisOrder(tokens(rails).join(" "));
    const o = emphasisOrder(tokens(ours).join(" "));
    if (r !== o) mismatches.push(`${where}\n  text:  ${JSON.stringify(text)}\n  rails: ${r}\n  ours:  ${o}`);
  };
  for (const e of dump.blocks as Entry[]) {
    const marked = lingoLineWords(stringInDialect(e.text, defaultDialect), defaultDialect).toMarkdown();
    compare(e.where, e.text, e.html, renderMarkdownHtmlOk(marked));
  }
  for (const e of dump.activities as Entry[]) {
    compare(e.where, e.text, e.html, renderMarkdown(e.text));
    compare(`${e.where} inline`, e.text, e.inline_no_links_html as string, renderMarkdownInlineNoLinks(e.text));
  }
  console.log(JSON.stringify({ checked, mismatches: mismatches.length }));
  if (process.env.PARITY_REPORT) {
    // The report quotes real dance text. Write it somewhere outside git.
    writeFileSync(process.env.PARITY_REPORT, mismatches.join("\n\n"));
  }
  expect(mismatches.length).toBeLessThanOrEqual(ACCEPTED_DIFFERENCES);
});
