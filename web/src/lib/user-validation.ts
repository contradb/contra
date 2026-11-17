// The rules for user accounts, and the wording of what's wrong when they're
// broken, carried over from the Rails app.

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72;

/** Emails are compared and stored trimmed and in lower case. */
export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function emailErrors(email: string): string[] {
  if (email.trim() === "") return ["Email can't be blank"];
  return /^[^@]+@[^@]+$/.test(email) ? [] : ["Email is invalid"];
}

export function nameErrors(name: string): string[] {
  const errors: string[] = [];
  if (name.length < 4) errors.push("Name is too short (minimum is 4 characters)");
  if (name.length > 100) errors.push("Name is too long (maximum is 100 characters)");
  // spammers sign up with names like https://spamsite.com
  if (name.includes("/")) errors.push("Name must not contain the character '/'");
  return errors;
}

export function passwordErrors(password: string, confirmation: string): string[] {
  const errors: string[] = [];
  if (password === "") errors.push("Password can't be blank");
  else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.push(`Password is too short (minimum is ${MIN_PASSWORD_LENGTH} characters)`);
  } else if (password.length > MAX_PASSWORD_LENGTH) {
    errors.push(`Password is too long (maximum is ${MAX_PASSWORD_LENGTH} characters)`);
  }
  if (password !== confirmation) errors.push("Password confirmation doesn't match Password");
  return errors;
}
