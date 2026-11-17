import { describe, expect, test } from "vitest";
import { renderMarkdown, renderMarkdownHtmlOk, renderMarkdownInlineNoLinks } from "./markdown";

const block = (inner: string) => `<div class="contra-markdown-block">${inner}</div>`;
const squish = (html: string) => html.replace(/\n/g, "");

describe("renderMarkdown", () => {
  test("paragraphs, emphasis", () => {
    expect(squish(renderMarkdown("some *fine* and **bold** words"))).toEqual(
      block("<p>some <em>fine</em> and <strong>bold</strong> words</p>"),
    );
  });

  test("a line break is a line break", () => {
    expect(squish(renderMarkdown("one\ntwo"))).toEqual(block("<p>one<br />two</p>"));
  });

  test("two trailing spaces give two line breaks, as they always have", () => {
    expect(squish(renderMarkdown("one  \ntwo"))).toEqual(block("<p>one<br /><br />two</p>"));
  });

  test("URLs become links, bare hostnames don't", () => {
    expect(squish(renderMarkdown("see http://example.com/a%20b and example.com"))).toEqual(
      block('<p>see <a href="http://example.com/a%20b">http://example.com/a%20b</a> and example.com</p>'),
    );
  });

  test("strikethrough is <del>, leaving <s> for dance terms", () => {
    expect(squish(renderMarkdown("~~gone~~"))).toEqual(block("<p><del>gone</del></p>"));
  });

  test("HTML is shown, not run", () => {
    expect(squish(renderMarkdown("<b>hi</b>"))).toEqual(block("<p>&lt;b&gt;hi&lt;/b&gt;</p>"));
  });

  test("'1)' does not start a list, '1.' does", () => {
    expect(squish(renderMarkdown("8) waltz & break"))).toEqual(block("<p>8) waltz &amp; break</p>"));
    expect(squish(renderMarkdown("1. one\n2. two"))).toEqual(block("<ol><li>one</li><li>two</li></ol>"));
  });

  test("a list needs a blank line before it", () => {
    expect(squish(renderMarkdown("notes:\n* not a list"))).toEqual(block("<p>notes:<br />* not a list</p>"));
    expect(squish(renderMarkdown("notes:\n\n* a list\n* of two"))).toEqual(
      block("<p>notes:</p><ul><li>a list</li><li>of two</li></ul>"),
    );
  });

  test("line breaks inside compact list items are not <br>", () => {
    expect(renderMarkdown("+ one\ncontinues\n+ two")).not.toContain("<br");
  });

  test("a heading needs no space after the #", () => {
    expect(squish(renderMarkdown("##Teaching"))).toEqual(block("<h2>Teaching</h2>"));
  });

  test("a backslash at the end of a line stays a backslash", () => {
    expect(squish(renderMarkdown("one\\\ntwo"))).toEqual(block("<p>one\\<br />two</p>"));
  });
});

describe("renderMarkdownHtmlOk", () => {
  test("formatting tags pass through", () => {
    const html = '<u>ladles</u> <s>men</s> <small>aside</small> <span class="hints">psst</span>';
    expect(squish(renderMarkdownHtmlOk(html))).toEqual(block(`<p>${html}</p>`));
  });

  test.each([
    ["<script>alert(1)</script>", "script"],
    ['<img src=x onerror="alert(1)">', "onerror"],
    ['<img src=x onerror="alert(1)">', "<img"],
    ['<a href="javascript:alert(1)">x</a>', "javascript:"],
    ["[x](javascript:alert(1))", "href"],
    ['<span style="position:fixed" onclick="alert(1)">x</span>', "onclick"],
    ['<span style="position:fixed">x</span>', "style"],
    ['<iframe src="https://example.com"></iframe>', "iframe"],
  ])("%s loses its %s", (input, forbidden) => {
    expect(renderMarkdownHtmlOk(input)).not.toContain(forbidden);
  });
});

describe("renderMarkdownInlineNoLinks", () => {
  test("renders links as their text", () => {
    expect(squish(renderMarkdownInlineNoLinks("a [waltz](http://example.com) break"))).toEqual(
      '<span class="contra-markdown-inline"><p>a waltz break</p></span>',
    );
  });

  test("does not link URLs", () => {
    expect(renderMarkdownInlineNoLinks("http://example.com")).not.toContain("<a");
  });
});
