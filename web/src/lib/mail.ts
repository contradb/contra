import "server-only";
import nodemailer from "nodemailer";
import { getEnv, getEnvBool } from "@/env";

export type Mail = { to: string; subject: string; html: string; text: string };

/**
 * Send an email, or with MAIL_TO_CONSOLE, print it to the server's console
 * (for development).
 */
export async function sendMail(mail: Mail): Promise<void> {
  if (getEnvBool("MAIL_TO_CONSOLE")) {
    console.log(`\n--- email (not sent: MAIL_TO_CONSOLE) ---\nTo: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n---\n`);
    return;
  }
  const user = getEnv("SMTP_USER");
  const transport = nodemailer.createTransport({
    host: getEnv("SMTP_HOST"),
    port: Number(getEnv("SMTP_PORT")),
    auth: user ? { user, pass: getEnv("SMTP_PASSWORD") } : undefined,
  });
  await transport.sendMail({ from: getEnv("MAIL_FROM"), ...mail });
}
