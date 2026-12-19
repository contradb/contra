// Every setting the app reads from the environment. One defineEnv call per
// setting. Each must be present when the server starts (an empty value is
// present); scripts/check-env.mjs refuses to let it start otherwise. Keep
// .env.example in step: a test checks that it mentions every name here.
import { defineEnv } from "./core.mts";

defineEnv("DATABASE_URL", "Postgres connection string, shared with the Rails app. Percent-encode the password.");

defineEnv("SESSION_SECRET", "Encrypts login cookies. At least 32 characters.");
defineEnv("SESSION_COOKIE_SECURE", '"true" to send the login cookie only over https (production), "false" for plain http (local development).');

defineEnv("SITE_URL", "The site's public address, used in links inside emails.");

defineEnv("HELP_DESK_NAME", "Name of the person who helps people use the site.");
defineEnv("HELP_DESK_EMAIL", "Their email address.");
defineEnv("CODER_NAME", "Name of the person who hears about bugs.");
defineEnv("CODER_EMAIL", "Their email address.");
defineEnv("DATA_MAVEN_NAME", "Name of the person who hears about problems with individual dances.");
defineEnv("DATA_MAVEN_EMAIL", "Their email address.");

defineEnv("MAIL_FROM", "The From address on outgoing mail (password resets).");
defineEnv("MAIL_TO_CONSOLE", '"true" to print outgoing mail to the server console instead of sending it (development), "false" to send it.');
defineEnv("SMTP_HOST", "Outgoing mail server.");
defineEnv("SMTP_PORT", "Outgoing mail server's port, e.g. 587.");
defineEnv("SMTP_USER", "Login for the mail server. Empty for none.");
defineEnv("SMTP_PASSWORD", "Password for SMTP_USER. Empty for none.");
