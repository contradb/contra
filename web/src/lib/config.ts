// The settings the app reads from the environment. See .env.example.

const REQUIRED_IN_PRODUCTION = [
  "DATABASE_URL",
  "SESSION_SECRET",
  "SITE_URL",
  "HELP_DESK_NAME",
  "HELP_DESK_EMAIL",
  "CODER_NAME",
  "CODER_EMAIL",
  "DATA_MAVEN_NAME",
  "DATA_MAVEN_EMAIL",
  "SMTP_HOST",
];

/** The names of required settings that are missing. */
export function missingSettings(env: Record<string, string | undefined>): string[] {
  const required = env.NODE_ENV === "production" ? REQUIRED_IN_PRODUCTION : ["DATABASE_URL", "SESSION_SECRET"];
  const missing = required.filter((name) => !env[name]);
  if (env.SESSION_SECRET && env.SESSION_SECRET.length < 32) missing.push("SESSION_SECRET (at least 32 characters)");
  return missing;
}
