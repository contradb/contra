import type { tags } from "@/db/schema";

export type Tag = typeof tags.$inferSelect;

const pluralize = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;

/**
 * A sentence saying who has applied a tag to a dance: "you have called this
 * transcription", "3 users have called this transcription". Null if the tag
 * doesn't have the words for it.
 */
export function tagDocumentation(tag: Tag, { me, otherCount }: { me: boolean; otherCount: number }): string | null {
  if (!tag.offSentence || !tag.onVerb || !tag.onPhrase) return null;
  const count = otherCount + (me ? 1 : 0);
  if (count === 0) return tag.offSentence;
  if (otherCount === 0) return `you ${tag.onVerb} ${tag.onPhrase}`;
  const verb = count === 1 ? (tag.onVerb3rdPersonSingular ?? tag.onVerb) : tag.onVerb;
  return `${pluralize(count, "user")} ${verb} ${tag.onPhrase}`;
}
