import type { Email } from "./sendEmail.ts";

// What each email says, in plain text and HTML. Mail apps ignore <style>
// tags and most CSS, so the HTML uses tables and inline styles, the way
// emails have to.

const GREEN = "#b6f4a3"; // the site's green
const DARK = "#0f0f0f";
// The {SWE} in the logo. 7.1:1 on DARK.
const LOGO_GREEN = "#20b621";
const MUTED = "#5c5c5c";

export function welcomeEmail(to: string, name: string, siteUrl: string): Email {
  return {
    to,
    subject: "Welcome to SWE Handbook",
    text: `Hi ${name},

Welcome to SWE Handbook! Pick a subject, study its flashcards, then test yourself to see what you know.

Start studying: ${siteUrl}/study

Good luck with your interviews!`,
    html: layout(`
      <p style="margin:0 0 16px">Hi ${escapeHtml(name)},</p>
      <p style="margin:0 0 24px">Welcome to SWE Handbook! Pick a subject,
        study its flashcards, then test yourself to see what you know.</p>
      ${button(`${siteUrl}/study`, "Start studying")}
      <p style="margin:24px 0 24px">Good luck with your interviews!</p>
      <p style="margin:0 0 8px;color:${MUTED};font-size:14px">If this button
        isn't working, click this link instead:</p>
      <p style="margin:0;font-size:14px;word-break:break-all">
        <a href="${siteUrl}/study" style="color:${DARK}">${siteUrl}/study</a></p>
    `),
  };
}

export function passwordResetEmail(
  to: string,
  name: string,
  link: string,
  minutesValid: number,
): Email {
  return {
    to,
    subject: "Reset Your Password",
    text: `Hi ${name},

Someone requested to reset the password for your SWE Handbook account. To create a new password, open this link within ${minutesValid} minutes:

${link}

If it wasn't you, ignore this email. Your password stays the same.`,
    html: layout(`
      <p style="margin:0 0 16px">Hi ${escapeHtml(name)},</p>
      <p style="margin:0 0 24px">Someone requested to reset the password for
        your SWE Handbook account. To create a new password, use this button
        within ${minutesValid} minutes.</p>
      ${button(link, "Reset password")}
      <p style="margin:24px 0 8px;color:${MUTED};font-size:14px">Or paste
        this link into your browser:</p>
      <p style="margin:0 0 24px;font-size:14px;word-break:break-all">
        <a href="${link}" style="color:${DARK}">${link}</a></p>
      <p style="margin:0;color:${MUTED};font-size:14px">If it wasn't you,
         please ignore this email.</p>
    `),
  };
}

// The frame every email shares: the name at the top, then a white card, on
// the site's dark background. The background is set on the table too,
// because some mail apps drop the <body>'s.
function layout(body: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500&family=Space+Grotesk:wght@700&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:${DARK}">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
    style="background:${DARK};padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
        style="max-width:520px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:${DARK}">
        <tr><td style="padding:0 0 16px;font-family:'Space Grotesk',Arial,Helvetica,sans-serif;font-size:20px;font-weight:700;color:#ffffff">
          <span style="font-family:'JetBrains Mono',Consolas,'Courier New',monospace;font-weight:500;color:${LOGO_GREEN}">{SWE}</span>
          Handbook
        </td></tr>
        <tr><td style="background:#ffffff;border-radius:12px;padding:32px">
          ${body}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// A link that looks like a button. Dark text on the green is 15:1.
function button(href: string, label: string): string {
  return `<a href="${href}" style="display:inline-block;background:${GREEN};color:${DARK};font-weight:bold;text-decoration:none;padding:12px 24px;border-radius:8px">${label}</a>`;
}

// A name is typed by the user, so it can't be allowed to add HTML of its
// own.
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
