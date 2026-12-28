import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
export const mailConfigured = () => !!(process.env.SMTP_URL && process.env.MAIL_FROM);
let transport: Transporter | undefined;
/** Returns whether the message was handed to the mail server. Callers must not claim delivery when it was not. */
export async function sendMail(to: string, subject: string, text: string) {
  if (!mailConfigured()) {
    if (process.env.NODE_ENV !== "production") console.info(`[mail not configured] To: ${to}\n${subject}\n${text}`);
    return false;
  }
  try { await (transport ??= nodemailer.createTransport(process.env.SMTP_URL!)).sendMail({ from: process.env.MAIL_FROM, to, subject, text }); return true; }
  catch (e) { console.error("Mail failed:", (e as Error).message); return false; }
}
