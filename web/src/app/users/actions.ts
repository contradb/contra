"use server";

import { and, count, eq, inArray, ne, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { MODERATIONS, type Moderation, activities, dances, db, duts, idioms, programs, users } from "@/db";
import { isLocalPath, requireUser } from "@/lib/access";
import { setFlash } from "@/lib/flash";
import { sendMail } from "@/lib/mail";
import {
  RESET_TOKEN_LIFETIME_MS,
  digestResetToken,
  hashPassword,
  newResetToken,
  verifyPassword,
} from "@/lib/passwords";
import { getSession, startSession } from "@/lib/session";
import { siteUrl } from "@/lib/site";
import { emailErrors, nameErrors, normalizeEmail, passwordErrors } from "@/lib/user-validation";

export type FormState = { errors: string[]; values?: Record<string, string> };

const field = (form: FormData, name: string) => String(form.get(name) ?? "");

const findByEmail = async (email: string) => {
  const [user] = await db.select().from(users).where(eq(users.email, normalizeEmail(email))).limit(1);
  return user;
};

async function clientIp(): Promise<string | null> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip");
}

const moderationIndex = (key: string): number | undefined => {
  const index = MODERATIONS.indexOf(key as Moderation);
  return index === -1 ? undefined : index;
};

export async function logout(): Promise<void> {
  const session = await getSession();
  session.destroy();
  await setFlash({ notice: "Signed out successfully." });
  redirect("/");
}

export async function login(_previous: FormState, form: FormData): Promise<FormState> {
  const email = field(form, "email");
  const user = await findByEmail(email);
  if (!user || !(await verifyPassword(field(form, "password"), user.encryptedPassword))) {
    return { errors: ["Invalid Email or password."], values: { email } };
  }

  const { afterLogin } = await getSession();
  const now = new Date();
  const ip = await clientIp();
  await db
    .update(users)
    .set({
      signInCount: user.signInCount + 1,
      lastSignInAt: user.currentSignInAt ?? now,
      lastSignInIp: user.currentSignInIp ?? ip,
      currentSignInAt: now,
      currentSignInIp: ip,
      updatedAt: now,
    })
    .where(eq(users.id, user.id));
  await startSession(user, { remember: form.get("remember_me") === "1" });
  await setFlash({ notice: "Signed in successfully." });
  redirect(isLocalPath(afterLogin) ? afterLogin : "/");
}

export async function signUp(_previous: FormState, form: FormData): Promise<FormState> {
  const email = normalizeEmail(field(form, "email"));
  const name = field(form, "name");
  const password = field(form, "password");
  const values = { email, name, moderation: field(form, "moderation"), news_email: field(form, "news_email") };

  const errors = [
    ...emailErrors(email),
    ...passwordErrors(password, field(form, "password_confirmation")),
    ...nameErrors(name),
  ];
  if (errors.length === 0 && (await findByEmail(email))) errors.push("Email has already been taken");
  if (errors.length) return { errors, values };

  const now = new Date();
  const ip = await clientIp();
  const user = await db.transaction(async (tx) => {
    // The very first account runs the site.
    const [{ existing }] = await tx.select({ existing: count() }).from(users);
    const [created] = await tx
      .insert(users)
      .values({
        email,
        name,
        encryptedPassword: await hashPassword(password),
        moderation: moderationIndex(values.moderation) ?? MODERATIONS.indexOf("unknown"),
        newsEmail: values.news_email !== "false",
        admin: existing === 0,
        signInCount: 1,
        currentSignInAt: now,
        lastSignInAt: now,
        currentSignInIp: ip,
        lastSignInIp: ip,
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    return created;
  });
  await startSession(user, { remember: false });
  await setFlash({ notice: "Welcome! You have signed up successfully." });
  redirect("/");
}

export async function updatePreferences(form: FormData): Promise<void> {
  const user = await requireUser("/users/edit");
  await db
    .update(users)
    .set({
      moderation: moderationIndex(field(form, "moderation")) ?? user.moderation,
      newsEmail: field(form, "news_email") !== "false",
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));
  await setFlash({ notice: "Preferences updated." });
  redirect("/");
}

export async function updateIdentity(_previous: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/users/edit");
  const email = normalizeEmail(field(form, "email"));
  const name = field(form, "name");
  const password = field(form, "password");
  const currentPassword = field(form, "current_password");

  const errors = [...emailErrors(email), ...nameErrors(name)];
  if (password !== "" || field(form, "password_confirmation") !== "") {
    errors.push(...passwordErrors(password, field(form, "password_confirmation")));
  }
  if (email !== user.email && (await findByEmail(email))) errors.push("Email has already been taken");
  if (currentPassword === "") errors.push("Current password can't be blank");
  else if (!(await verifyPassword(currentPassword, user.encryptedPassword))) errors.push("Current password is invalid");
  if (errors.length) return { errors, values: { email, name } };

  const [updated] = await db
    .update(users)
    .set({
      email,
      name,
      ...(password ? { encryptedPassword: await hashPassword(password) } : {}),
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id))
    .returning();
  // A new password ends every session, this one included; start it afresh.
  await startSession(updated, { remember: false });
  await setFlash({ notice: "Your account has been updated successfully." });
  redirect("/");
}

/** Delete the logged-in user's account and everything they've entered. */
export async function deleteAccount(): Promise<void> {
  const user = await requireUser("/users/edit");
  await db.transaction(async (tx) => {
    const theirDances = tx.select({ id: dances.id }).from(dances).where(eq(dances.userId, user.id));
    const theirPrograms = tx.select({ id: programs.id }).from(programs).where(eq(programs.userId, user.id));
    await tx.delete(activities).where(inArray(activities.programId, theirPrograms));
    await tx.delete(programs).where(eq(programs.userId, user.id));
    // Other people's programs may include this user's dances. Those programs
    // keep their place for the dance, with its title as a note.
    await tx
      .update(activities)
      .set({
        danceId: null,
        text: sql`concat_ws(' ', nullif(${activities.text}, ''), '(' || (select title from dances where dances.id = ${activities.danceId}) || ', since deleted)')`,
      })
      .where(inArray(activities.danceId, theirDances));
    await tx.delete(duts).where(inArray(duts.danceId, theirDances));
    await tx.delete(duts).where(eq(duts.userId, user.id));
    await tx.delete(dances).where(eq(dances.userId, user.id));
    await tx.delete(idioms).where(eq(idioms.userId, user.id));
    await tx.delete(users).where(eq(users.id, user.id));
  });
  (await getSession()).destroy();
  await setFlash({ notice: "Bye! Your account has been successfully cancelled. We hope to see you again soon." });
  redirect("/");
}

export async function requestPasswordReset(_previous: FormState, form: FormData): Promise<FormState> {
  const email = field(form, "email");
  if (email.trim() === "") return { errors: ["Email can't be blank"] };
  const user = await findByEmail(email);
  if (!user) return { errors: ["Email not found"], values: { email } };

  const { token, digest } = newResetToken();
  const now = new Date();
  await db
    .update(users)
    .set({ resetPasswordToken: digest, resetPasswordSentAt: now, updatedAt: now })
    .where(eq(users.id, user.id));
  const link = `${siteUrl()}/users/password/edit?reset_password_token=${token}`;
  await sendMail({
    to: user.email,
    subject: "Reset password instructions",
    text:
      `Hello ${user.email}!\n\n` +
      `Someone has requested a link to change your password. You can do this through the link below.\n\n` +
      `${link}\n\n` +
      `If you didn't request this, please ignore this email.\n` +
      `Your password won't change until you access the link above and create a new one.\n`,
    html:
      `<p>Hello ${user.email.replace(/[<>&"]/g, "")}!</p>` +
      `<p>Someone has requested a link to change your password. You can do this through the link below.</p>` +
      `<p><a href="${link}">Change my password</a></p>` +
      `<p>If you didn't request this, please ignore this email.</p>` +
      `<p>Your password won't change until you access the link above and create a new one.</p>`,
  });
  await setFlash({
    notice: "You will receive an email with instructions on how to reset your password in a few minutes.",
  });
  redirect("/users/sign_in");
}

export async function resetPassword(_previous: FormState, form: FormData): Promise<FormState> {
  const token = field(form, "reset_password_token");
  const password = field(form, "password");
  const [user] = token
    ? await db
        .select()
        .from(users)
        .where(and(eq(users.resetPasswordToken, digestResetToken(token)), ne(users.resetPasswordToken, "")))
        .limit(1)
    : [];
  if (!user) return { errors: ["Reset password token is invalid"] };
  const sentAt = user.resetPasswordSentAt?.getTime() ?? 0;
  if (Date.now() - sentAt > RESET_TOKEN_LIFETIME_MS) {
    return { errors: ["Reset password token has expired, please request a new one"] };
  }
  const errors = passwordErrors(password, field(form, "password_confirmation"));
  if (errors.length) return { errors };

  const [updated] = await db
    .update(users)
    .set({
      encryptedPassword: await hashPassword(password),
      resetPasswordToken: null,
      resetPasswordSentAt: null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id))
    .returning();
  await startSession(updated, { remember: false });
  await setFlash({ notice: "Your password has been changed successfully. You are now signed in." });
  redirect("/");
}
