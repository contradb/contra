import { expect, test } from "vitest";
import { type Tag, tagDocumentation } from "./tags";

const verified = {
  name: "verified",
  onVerb: "have called",
  onVerb3rdPersonSingular: "has called",
  onPhrase: "this transcription",
  offSentence: "no known calls of this transcription",
} as Tag;

test("nobody", () => {
  expect(tagDocumentation(verified, { me: false, otherCount: 0 })).toEqual("no known calls of this transcription");
});

test("just me", () => {
  expect(tagDocumentation(verified, { me: true, otherCount: 0 })).toEqual("you have called this transcription");
});

test("one other user", () => {
  expect(tagDocumentation(verified, { me: false, otherCount: 1 })).toEqual("1 user has called this transcription");
});

test("me and others are counted together", () => {
  expect(tagDocumentation(verified, { me: true, otherCount: 1 })).toEqual("2 users have called this transcription");
  expect(tagDocumentation(verified, { me: false, otherCount: 3 })).toEqual("3 users have called this transcription");
});

test("without a third-person verb, the plain verb is used", () => {
  const tag = { ...verified, onVerb3rdPersonSingular: null } as Tag;
  expect(tagDocumentation(tag, { me: false, otherCount: 1 })).toEqual("1 user have called this transcription");
});

test("a tag without the words has no documentation", () => {
  expect(tagDocumentation({ ...verified, onVerb: null } as Tag, { me: true, otherCount: 0 })).toBeNull();
});
