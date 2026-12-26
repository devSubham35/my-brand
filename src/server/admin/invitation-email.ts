import { emailLogo } from "./email-logo";

export async function invitationEmail(url: string) {
  const logo = await emailLogo(130);
  const href = url.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
  const intro = "You’ve been invited to manage orders, payments and store settings for BROS MAKHANA.";
  const setup = "Set your admin password, then sign in to the admin panel. No storefront account is needed.";
  const privacy = "This link is just for you. Please don’t forward it. If you weren’t expecting this invitation, you can ignore this email.";
  return {
    subject: "You’re invited to manage BROS MAKHANA",
    attachments: logo.attachments,
    text: [intro, setup, "Accept your invitation within 24 hours", url, privacy].join("\n\n"),
    html: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>BROS MAKHANA admin invitation</title>
</head>
<body style="margin:0;background:#faf3e8;font-family:Arial,Helvetica,sans-serif;color:#291b15">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all">Accept your admin invitation within 24 hours to get started.</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#faf3e8">
    <tr><td align="center" style="padding:32px 12px">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#fffdf9"
        style="max-width:540px;border:1px solid #e8dac9;border-radius:18px;border-spacing:0">
        <tr><td align="center" bgcolor="#291b15" style="border-radius:17px 17px 0 0;border-bottom:4px solid #ff922e;padding:20px;color:#fff6e5;font-weight:bold">
          ${logo.html}
        </td></tr>
        <tr><td align="center" style="padding:32px 6% 26px">
          <p style="margin:0 0 10px;color:#ad470e;font-size:11px;line-height:16px;font-weight:bold;letter-spacing:2px">ADMIN ACCESS</p>
          <h1 style="margin:0 0 14px;font-size:30px;line-height:36px;letter-spacing:-1px;color:#291b15">Join the team</h1>
          <p style="margin:0 auto 22px;max-width:380px;font-size:16px;line-height:25px;color:#58483f">${intro}</p>
          <table role="presentation" cellspacing="0" cellpadding="0" align="center">
            <tr><td bgcolor="#ff922e" style="border-radius:8px;mso-padding-alt:15px 28px">
              <a href="${href}" style="display:block;padding:15px 28px;font-size:16px;line-height:20px;color:#291b15;font-weight:bold;text-decoration:none">Accept invitation &rarr;</a>
            </td></tr>
          </table>
          <p style="clear:both;margin:0;padding-top:12px;font-size:13px;line-height:20px;color:#705e52">This link expires in <strong>24 hours</strong>.</p>
          <p style="margin:22px auto 0;max-width:390px;font-size:14px;line-height:22px;color:#58483f">${setup}</p>
        </td></tr>
        <tr><td align="center" style="border-top:1px solid #eddfcf;padding:18px 7%;font-size:12px;line-height:19px;color:#766354">${privacy}</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
  };
}
