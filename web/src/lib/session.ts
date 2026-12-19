import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { eq } from "drizzle-orm";
import { db, users } from "@/db";
import { getEnv, getEnvBool } from "@/env";
import { passwordSalt } from "./passwords";

export type SessionData = {
  userId?: number;
  /** identifies the password the user logged in with; see passwordSalt */
  salt?: string;
  /** where to go after logging in, when a page sent the visitor to log in */
  afterLogin?: string;
};

const TWO_WEEKS = 14 * 24 * 60 * 60;

function sessionOptions({ remember = false } = {}) {
  const password = getEnv("SESSION_SECRET");
  if (password.length < 32) {
    throw new Error("SESSION_SECRET must be set to at least 32 characters");
  }
  return {
    password,
    cookieName: "contradb_session",
    cookieOptions: {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: getEnvBool("SESSION_COOKIE_SECURE"),
      // Without "remember me" the cookie lasts until the browser closes.
      maxAge: remember ? TWO_WEEKS : undefined,
    },
  };
}

/** The login session. It can be read anywhere, but saved only from actions and route handlers. */
export async function getSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions());
}

export type User = typeof users.$inferSelect;

/** Start a login session for the user. Call from an action or route handler. */
export async function startSession(user: User, { remember }: { remember: boolean }): Promise<void> {
  const session = await getIronSession<SessionData>(await cookies(), sessionOptions({ remember }));
  session.userId = user.id;
  session.salt = passwordSalt(user.encryptedPassword);
  delete session.afterLogin;
  await session.save();
}

/** The logged-in user, or null. Looked up once per request. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const { userId, salt } = await getSession();
  if (!userId) return null;
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  // A session started before the password last changed is no longer good.
  if (!user || passwordSalt(user.encryptedPassword) !== salt) return null;
  return user;
});
