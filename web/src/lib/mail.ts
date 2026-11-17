import "server-only";
import nodemailer from "nodemailer";

export type Mail = { to: string; subject: string; html: string; text: string };

const from = () => process.env.MAIL_FROM ?? "rails@contradb.com";

/**
 * Send an email. Without SMTP settings, development prints the email to the
 * server's console instead; production refuses to start sending into the void.
 */
export async function sendMail(mail: Mail): Promise<void> {
  const host = process.env.SMTP_HOST;
  if (!host) {
    if (process.env.NODE_ENV === "production") throw new Error("SMTP_HOST must be set to send email");
    console.log(`\n--- email (not sent: SMTP_HOST is unset) ---\nTo: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n---\n`);
    return;
  }
  const transport = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT ?? 587),
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
  });
  await transport.sendMail({ from: from(), ...mail });
}
