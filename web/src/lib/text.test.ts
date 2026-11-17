import { expect, test } from "vitest";
import { titleize, truncateAtSpace, unescapeHtml } from "./text";

test("titleize capitalizes each word", () => {
  expect(titleize("do si do")).toEqual("Do Si Do");
  expect(titleize("box the gnat")).toEqual("Box The Gnat");
  expect(titleize("give & take")).toEqual("Give & Take");
  expect(titleize("zig-zag")).toEqual("Zig Zag");
  expect(titleize("partner's choice")).toEqual("Partner's Choice");
});

test("truncateAtSpace cuts at a space and marks the cut", () => {
  expect(truncateAtSpace("short", 70)).toEqual("short");
  expect(truncateAtSpace("one two three four", 12)).toEqual("one two...");
  expect(truncateAtSpace("abcdefghijklmnop", 10)).toEqual("abcdefg...");
  expect(truncateAtSpace("exactly ten", 11)).toEqual("exactly ten");
});

test("unescapeHtml undoes HTML escaping", () => {
  expect(unescapeHtml("balance &amp; swing &lt;fast&gt; &quot;x&quot; &#39;y&#39;")).toEqual("balance & swing <fast> \"x\" 'y'");
});
