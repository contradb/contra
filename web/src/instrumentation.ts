import { missingSettings } from "@/lib/config";

/** Runs once when the server starts: refuse to start half-configured. */
export function register() {
  const missing = missingSettings(process.env);
  if (missing.length) {
    throw new Error(`Missing settings: ${missing.join(", ")}. See .env.example.`);
  }
}
