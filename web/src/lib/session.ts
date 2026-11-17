import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { eq } from "drizzle-orm";
import { db, users } from "@/db";

export type SessionData = {
  userId?: number;
  /** where to go after logging in, when a page sent the visitor to log in */
  afterLogin?: string;
};

function sessionOptions() {
  const password = process.env.SESSION_SECRET;
  if (!password || password.length < 32) {
    throw new Error("SESSION_SECRET must be set to at least 32 characters");
  }
  return {
    password,
    cookieName: "contradb_session",
    cookieOptions: {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
    },
  };
}

/** The login session. It can be read anywhere, but saved only from actions and route handlers. */
export async function getSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions());
}

export type User = typeof users.$inferSelect;

/** The logged-in user, or null. Looked up once per request. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const { userId } = await getSession();
  if (!userId) return null;
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return user ?? null;
});
