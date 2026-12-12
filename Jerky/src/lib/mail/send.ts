import nodemailer, { type Transporter } from "nodemailer";
import { headerSafe } from "./template";

export type Mail = { to: string; subject: string; text: string };

let transport: Transporter | null | undefined;

/** SMTP from SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASSWORD; null when not configured. */
function smtp(): Transporter | null {
  if (transport !== undefined) return transport;
  const host = process.env.SMTP_HOST;
  if (!host) {
    transport = null;
    return transport;
  }
  const port = Number(process.env.SMTP_PORT ?? 587);
  transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD ?? "" } : undefined,
  });
  return transport;
}

/** The admin inbox for notifications: MAIL_ADMIN, otherwise ADMIN_EMAIL. */
export function adminInbox(): string | null {
  return process.env.MAIL_ADMIN || process.env.ADMIN_EMAIL || null;
}

/** Absolute links in mails need the public address of the site. */
export function siteUrl(path: string): string {
  const base = (process.env.SITE_URL || "http://127.0.0.1:3000").replace(/\/+$/, "");
  return `${base}${path}`;
}

/**
 * Sends a plain-text mail. Never throws: a mail problem must not break checkout or the admin.
 * Without SMTP settings the mail is only written to the server log.
 */
export async function sendMail(mail: Mail): Promise<void> {
  const to = headerSafe(mail.to);
  const subject = headerSafe(mail.subject);
  if (!to.includes("@")) return;
  const transporter = smtp();
  if (!transporter) {
    console.info(`[mail] SMTP is not configured. Would send to ${to}: ${subject}`);
    return;
  }
  try {
    await transporter.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text: mail.text });
  } catch (error) {
    console.error(`[mail] Sending "${subject}" failed:`, error instanceof Error ? error.message : error);
  }
}
