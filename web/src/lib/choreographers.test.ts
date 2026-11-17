import { expect, test } from "vitest";
import { humanize, publishOf, titleize, websiteLabel, websiteUrl } from "./choreographers";

test("publishOf reads the stored number", () => {
  expect(publishOf({ publish: 0 })).toEqual("never");
  expect(publishOf({ publish: 5 })).toEqual("sometimes");
  expect(publishOf({ publish: 9 })).toEqual("deceased_and_unknown");
  expect(publishOf({ publish: 10 })).toEqual("always");
  expect(publishOf({ publish: null })).toBeNull();
});

test("titleize and humanize", () => {
  expect(titleize("deceased_and_unknown")).toEqual("Deceased And Unknown");
  expect(humanize("deceased_and_unknown")).toEqual("Deceased and unknown");
});

test("website label drops the scheme, website url adds one", () => {
  expect(websiteLabel("https://example.com/dances")).toEqual("example.com/dances");
  expect(websiteLabel("example.com")).toEqual("example.com");
  expect(websiteUrl("example.com")).toEqual("http://example.com");
  expect(websiteUrl("https://example.com")).toEqual("https://example.com");
});
