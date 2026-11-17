import "server-only";

// The people behind the site's contact links. Rails kept these in its
// encrypted credentials; here they come from the environment.
export type Contact = { name: string; email: string };

const PLACEHOLDER_EMAIL = "dummy_testing_email_vault_entry@example.com";

function contact(prefix: string): Contact {
  const email = process.env[`${prefix}_EMAIL`];
  const name = process.env[`${prefix}_NAME`];
  if (email && name) return { email, name };
  if (process.env.NODE_ENV === "production") {
    throw new Error(`${prefix}_EMAIL and ${prefix}_NAME must be set`);
  }
  return { email: email ?? PLACEHOLDER_EMAIL, name: name ?? PLACEHOLDER_EMAIL };
}

/** Helps people use the site, and fixes or takes down dances on request. */
export const helpDesk = () => contact("HELP_DESK");
/** Hears about bugs. */
export const coder = () => contact("CODER");
/** Hears about problems with individual dances. */
export const dataMaven = () => contact("DATA_MAVEN");
