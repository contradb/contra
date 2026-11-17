// Renders the markdown users write in dance notes, preambles and programs.
//
// Everything is sanitized on the way out: only formatting tags survive, so
// what a user types can't run scripts in someone else's browser.
import MarkdownIt from "markdown-it";
import sanitizeHtml from "sanitize-html";

/**
 * One of markdown-it's own rules, so that a replacement can defer to it.
 * markdown-it doesn't hand these out by name, hence the look inside.
 */
function ruleNamed<Rule>(ruler: { getRules(chain: string): Rule[] }, name: string): Rule {
  const rules = (ruler as unknown as { __rules__: { name: string; fn: Rule }[] }).__rules__;
  const rule = rules?.find((candidate) => candidate.name === name);
  if (!rule) throw new Error(`markdown-it has no rule named ${name}`);
  return rule.fn;
}

// The Rails app rendered markdown with Redcarpet, which predates the
// CommonMark standard that markdown-it follows. Years of dance notes were
// written against Redcarpet's behaviour, so where the two disagree on text
// people really wrote, markdown-it is adjusted to match.
function engine(options: { html: boolean; links: boolean }) {
  const md = new MarkdownIt({ html: options.html, breaks: true, linkify: options.links });
  md.disable("table");

  // "1)" doesn't start a list, only "1." does; and a list needs a blank line
  // before it, so "notes:\n* like this" stays one paragraph.
  const listRule = ruleNamed(md.block.ruler, "list");
  md.block.ruler.at(
    "list",
    (state, startLine, endLine, silent) => {
      const start = state.bMarks[startLine] + state.tShift[startLine];
      if (/^\d+\)/.test(state.src.slice(start, start + 12))) return false;
      // In silent mode the question is "does this line end the paragraph
      // above?" A line indented less than the block we're in is the next
      // item of an enclosing list, which does; anything else doesn't.
      const interruptsParagraph =
        silent && state.parentType === "paragraph" && state.sCount[startLine] >= state.blkIndent;
      if (interruptsParagraph) return false;
      return listRule(state, startLine, endLine, silent);
    },
    { alt: ["paragraph", "reference", "blockquote"] },
  );

  // A backslash at the end of a line is just a backslash.
  const escapeRule = ruleNamed(md.inline.ruler, "escape");
  md.inline.ruler.at("escape", (state, silent) => {
    if (state.src.charCodeAt(state.pos + 1) === 0x0a) return false;
    return escapeRule(state, silent);
  });

  // A line break inside a paragraph is a <br>, but not inside the items of
  // a compact list.
  md.core.ruler.push("no_breaks_in_tight_lists", (state) => {
    state.tokens.forEach((token, i) => {
      if (token.type !== "inline" || !state.tokens[i - 1]?.hidden) return;
      for (const child of token.children ?? []) {
        if (child.type === "softbreak") {
          child.type = "text";
          child.content = "\n";
        }
      }
    });
  });
  // Two trailing spaces, meant as a line break, gave two.
  md.renderer.rules.hardbreak = () => "<br>\n<br>\n";

  // ~~struck~~ is <del>; <s> is reserved for marking up dance terms.
  md.renderer.rules.s_open = () => "<del>";
  md.renderer.rules.s_close = () => "</del>";

  // Only real URLs become links, not anything that looks like a hostname,
  // and a link's text is the URL exactly as typed.
  md.linkify.set({ fuzzyLink: false, fuzzyEmail: true });
  md.normalizeLinkText = (url) => url;

  if (!options.links) {
    md.renderer.rules.link_open = () => "";
    md.renderer.rules.link_close = () => "";
  }
  return md;
}

/** "#Heading" is a heading even without a space after the #. */
function spaceAfterHeadingMarks(text: string): string {
  return text.replace(/^(#{1,6})(?=[^#\s])/gm, "$1 ");
}

const plain = engine({ html: false, links: true });
const htmlOk = engine({ html: true, links: true });
const noLinks = engine({ html: false, links: false });

const SAFE: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "br", "hr", "div", "span",
    "strong", "b", "em", "i", "u", "s", "del", "small", "sub", "sup", "nobr",
    "h1", "h2", "h3", "h4", "h5", "h6",
    "ul", "ol", "li", "blockquote", "pre", "code",
    "a",
  ],
  allowedAttributes: {
    a: ["href", "title"],
    span: ["class"],
    div: ["class"],
    ul: ["type"],
    ol: ["type", "start"],
  },
  allowedSchemes: ["http", "https", "ftp", "mailto"],
};

const sanitize = (html: string) => sanitizeHtml(html, SAFE);

/** A block of markdown, with any HTML in it shown as text. */
export function renderMarkdown(text: string): string {
  return `<div class="contra-markdown-block">${sanitize(plain.render(spaceAfterHeadingMarks(text)))}</div>`;
}

/**
 * A block of markdown in which formatting tags are let through. Dance notes
 * need this: marking up dance terms wraps them in <u> and <s>, and some
 * users write the odd <small> or <strong> themselves.
 */
export function renderMarkdownHtmlOk(text: string): string {
  return `<div class="contra-markdown-block">${sanitize(htmlOk.render(spaceAfterHeadingMarks(text)))}</div>`;
}

/** Markdown for use inside a link: it must not produce links of its own. */
export function renderMarkdownInlineNoLinks(text: string): string {
  return `<span class="contra-markdown-inline">${sanitize(noLinks.render(spaceAfterHeadingMarks(text)))}</span>`;
}
