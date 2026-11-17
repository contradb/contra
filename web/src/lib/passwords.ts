import "server-only";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";

// Passwords are bcrypt hashes in users.encrypted_password, exactly as the
// Rails app (through Devise) stored them, so existing passwords keep working.
const COST = 10;

export const hashPassword = (password: string) => bcrypt.hash(password, COST);

export async function verifyPassword(password: string, encryptedPassword: string): Promise<boolean> {
  if (!encryptedPassword) return false;
  return bcrypt.compare(password, encryptedPassword);
}

/**
 * Identifies the password a session was started with. Sessions carry it, so
 * that changing a password logs out every session started with the old one.
 */
export const passwordSalt = (encryptedPassword: string) => encryptedPassword.slice(0, 29);

/** A fresh password-reset token: the secret to email, and the digest to store. */
export function newResetToken(): { token: string; digest: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, digest: digestResetToken(token) };
}

export const digestResetToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** How long a password-reset link works. */
export const RESET_TOKEN_LIFETIME_MS = 6 * 60 * 60 * 1000;
