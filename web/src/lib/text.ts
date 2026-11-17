/**
 * "do si do" -> "Do Si Do", for headings. Hyphens and underscores become
 * spaces, as they did in the Rails app.
 */
export function titleize(text: string): string {
  return text.replace(/[-_]/g, " ").replace(/(?<![A-Za-z0-9_]['’`()])\b[a-z]/g, (c) => c.toUpperCase());
}

/**
 * Cut text to at most `length` characters, ending at a space and adding
 * "..." if anything was cut.
 */
export function truncateAtSpace(text: string, length: number): string {
  if (text.length <= length) return text;
  const room = length - 3;
  const lastSpace = text.lastIndexOf(" ", room);
  return text.slice(0, lastSpace === -1 ? room : lastSpace) + "...";
}

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };

/** Turn the five entities HTML escaping produces back into characters. */
export function unescapeHtml(text: string): string {
  return text.replace(/&(amp|lt|gt|quot|#39);/g, (entity) => ENTITIES[entity]);
}
