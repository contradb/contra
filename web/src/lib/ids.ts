/** The largest id Postgres's `integer` holds. A bigger number can't be the id of anything. */
const MAX_ID = 2_147_483_647;

/**
 * Could this text from a URL or a form be the id of a record? Asking the
 * database about "99999999999" doesn't get "not found": it gets an error.
 */
export function isRecordId(text: unknown): boolean {
  return typeof text === "string" && /^\d+$/.test(text) && Number(text) <= MAX_ID;
}
