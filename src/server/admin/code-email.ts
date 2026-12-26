import { emailLogo } from "./email-logo";

export async function adminCodeEmail(purpose: "login" | "reset", code: string) {
  const logo = await emailLogo(110);
  const title = purpose === "login" ? "Admin sign-in code" : "Password reset code";
  const note = "Expires in 10 minutes. Keep this code private.";
  return {
    subject: `BROS MAKHANA · ${title}`,
    attachments: logo.attachments,
    text: [title, code, note].join("\n\n"),
    html: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title}</title>
</head>
<body style="margin:0;background:#faf3e8;font-family:Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#faf3e8">
    <tr><td align="center" style="padding:24px 12px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#fffdf9"
        style="max-width:440px;border:1px solid #e8dac9;border-radius:16px">
        <tr><td align="center" bgcolor="#291b15" style="padding:14px;border-radius:15px 15px 0 0;border-bottom:3px solid #ff922e;color:#fff6e5;font-weight:bold">
          ${logo.html}
        </td></tr>
        <tr><td align="center" style="padding:24px 14px;color:#291b15">
          <h1 style="margin:0 0 16px;font-size:20px;line-height:26px">${title}</h1>
          <table role="presentation" cellspacing="0" cellpadding="0">
            <tr><td bgcolor="#fff0dc" style="border:1px solid #ffd4a5;border-radius:10px;padding:12px 16px 12px 23px;font:bold 32px/40px 'Courier New',monospace;letter-spacing:7px;white-space:nowrap;color:#291b15">${code}</td></tr>
          </table>
          <p style="margin:16px 0 0;font-size:13px;line-height:20px;color:#69564a">${note}</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
  };
}
