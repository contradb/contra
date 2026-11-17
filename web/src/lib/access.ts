import "server-only";
import { redirect } from "next/navigation";
import { type User, getCurrentUser } from "./session";

// Why a visitor was turned away. Each has a message for someone who is
// logged in (and so simply isn't allowed) and one for someone who isn't
// (and might be, once they log in). See app/denied/route.ts.
export const DENIALS = {
  "not-yours": {
    denied: "You don't have access to that",
    login: "You don't have access to that - maybe you would if you logged in?",
  },
  "dance-private": {
    denied: "the link to that dance is not shared, so you can't see it",
    login: "the link to that dance is not shared - maybe it's yours and you could see it if you logged in?",
  },
  admin: {
    denied: "Only an admin can do this",
    login: "Only an admin can do this",
  },
  login: {
    denied: "You need to sign in or sign up before continuing.",
    login: "You need to sign in or sign up before continuing.",
  },
  tag: {
    denied: "Login to tag dances",
    login: "Login to tag dances",
  },
} as const;

export type Denial = keyof typeof DENIALS;

/**
 * Turn the visitor away from the page at `from`. If they aren't logged in
 * they go to the login page, and come back to `from` afterwards; if they
 * are, they go back where they came from. Either way they're told why.
 */
export function deny(reason: Denial, from: string): never {
  redirect(`/denied?reason=${reason}&from=${encodeURIComponent(from)}`);
}

/** The logged-in user; visitors are sent to log in and then back to `from`. */
export async function requireUser(from: string): Promise<User> {
  const user = await getCurrentUser();
  if (!user) deny("login", from);
  return user;
}

/** The logged-in admin; everyone else is turned away. */
export async function requireAdmin(from: string): Promise<User> {
  const user = await getCurrentUser();
  if (!user?.admin) deny("admin", from);
  return user;
}

/** Is this a path on this site, safe to redirect to? */
export function isLocalPath(path: unknown): path is string {
  return typeof path === "string" && /^\/(?![/\\])/.test(path);
}
