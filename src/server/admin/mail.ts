import { createTransport } from "nodemailer";

export function adminMailer() {
  const host = process.env.SMTP_HOST?.trim().toLowerCase();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASSWORD;
  // Gmail displays app passwords in groups of four.
  const pass = host === "smtp.gmail.com" ? password?.replace(/\s/g, "") : password;
  const sender = process.env.ADMIN_INVITE_FROM?.trim();
  if (!host || !user || !pass || !Number.isInteger(port) || port < 1 || port > 65535) return null;
  const from = sender && !sender.includes("@") ? { name: sender, address: user } : sender || user;
  if (!sender?.includes("@") && !user.includes("@")) return null;
  const transport = createTransport({
    host, port, secure: port === 465, requireTLS: true,
    auth: { user, pass },
    connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 15000,
  });
  return { transport, from };
}
