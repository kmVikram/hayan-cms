// lib/email/send.ts
import "server-only";
import nodemailer from "nodemailer";
import { CODE_MAX_AGE_MS } from "@/lib/auth/constants";

// Some networks refuse email connections for a few seconds at a time, so keep
// trying for a while before telling the person it failed.
const RETRY_FOR_MS = 12_000;
const RETRY_EVERY_MS = 1_500;

/**
 * Email a sign-in code from our Gmail account. Throws if it couldn't be sent.
 *
 * GMAIL_APP_PASSWORD is a 16-letter app password from
 * https://myaccount.google.com/apppasswords, never the account's real password.
 * To move to another email service later, this is the only file to change.
 */
export async function sendLoginCode(to: string, code: string): Promise<void> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, ""); // Google shows it with spaces

  if (!user || !pass) {
    // On your own machine the code goes to the terminal, so you can work without Gmail.
    if (process.env.NODE_ENV === "development") {
      console.log(`\n[dev only] Sign-in code for ${to}: ${code}\n`);
      return;
    }
    throw new Error("GMAIL_USER and GMAIL_APP_PASSWORD must be set to send sign-in codes.");
  }

  const minutes = CODE_MAX_AGE_MS / 60_000;
  const message = {
    from: { name: "Hayan CMS", address: user },
    to,
    subject: `${code} is your Hayan CMS code`,
    text: `Your Hayan CMS sign-in code is ${code}.\n\nIt works for ${minutes} minutes. If you didn't try to sign in, ignore this email and don't share the code.`,
    html: `<div style="font-family:Arial,sans-serif;color:#000;max-width:420px">
  <p style="font-size:16px">Your Hayan CMS sign-in code:</p>
  <p style="font-size:34px;font-weight:700;letter-spacing:8px;background:#FFE066;border:2px solid #000;border-radius:6px;padding:14px;text-align:center;margin:0">${code}</p>
  <p style="font-size:14px">It works for ${minutes} minutes. If you didn't try to sign in, ignore this email and don't share the code.</p>
</div>`,
  };

  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true, // encrypted from the first byte
    auth: { user, pass },
    // Someone is waiting on the login page, so give up quickly instead of hanging.
    connectionTimeout: 5_000,
    greetingTimeout: 5_000,
    socketTimeout: 15_000,
  });

  const giveUpAt = Date.now() + RETRY_FOR_MS;
  while (true) {
    try {
      await transport.sendMail(message);
      return;
    } catch (error) {
      // CONN = never got, or lost, the connection. Anything else, like a refused
      // password, won't fix itself. At worst the same code arrives twice.
      const connectionProblem = (error as { command?: string }).command === "CONN";
      if (!connectionProblem || Date.now() + RETRY_EVERY_MS > giveUpAt) throw error;
      await new Promise((resolve) => setTimeout(resolve, RETRY_EVERY_MS));
    }
  }
}
