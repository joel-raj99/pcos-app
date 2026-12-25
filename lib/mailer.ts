import nodemailer from "nodemailer";

export interface ResetEmailResult {
  delivered: boolean;
  mode: "smtp" | "console";
}

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const from =
    process.env.SMTP_FROM?.trim() ||
    (user ? `"Zenvyra AI" <${user}>` : "no-reply@zenvyra.local");

  if (!host || !user || !pass) {
    return null;
  }

  return { host, port, secure, user, pass, from };
}

export async function sendPasswordResetEmail(input: {
  to: string;
  fullName: string;
  resetUrl: string;
  expiresMinutes: number;
}): Promise<ResetEmailResult> {
  const smtp = getSmtpConfig();

  if (!smtp) {
    console.log("\n========================================================");
    console.log("[Zenvyra Auth] Password reset email preview (SMTP unset)");
    console.log(`To:      ${input.to}`);
    console.log(`Expires: in ${input.expiresMinutes} minutes`);
    console.log(`Link:    ${input.resetUrl}`);
    console.log("========================================================\n");
    return { delivered: false, mode: "console" };
  }

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: {
      user: smtp.user,
      pass: smtp.pass,
    },
  });

  const safeName = input.fullName
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

  await transporter.sendMail({
    from: smtp.from,
    to: input.to,
    subject: "Reset your Zenvyra password",
    text: `Hi ${input.fullName},\n\nWe received a request to reset your Zenvyra password. Open the link below within ${input.expiresMinutes} minutes:\n\n${input.resetUrl}\n\nIf you didn't request this, you can safely ignore this email.`,
    html: `
      <div style="font-family: Arial, Helvetica, sans-serif; background:#fff5f7; padding:32px 16px; color:#3b0a1f;">
        <div style="max-width:480px; margin:0 auto; background:#ffffff; border:1px solid #f3cddb; border-radius:20px; padding:28px;">
          <p style="margin:0 0 12px; font-size:13px; font-weight:700; letter-spacing:0.08em; text-transform:uppercase; color:#be185d;">Zenvyra AI</p>
          <h1 style="margin:0 0 12px; font-size:22px; line-height:1.25; color:#3b0a1f;">Reset your password</h1>
          <p style="margin:0 0 18px; font-size:14.5px; line-height:1.6; color:#6b2741;">
            Hi ${safeName}, click the button below to choose a new password for your Zenvyra account. This link expires in ${input.expiresMinutes} minutes.
          </p>
          <p style="margin:0 0 20px;">
            <a href="${input.resetUrl}" style="display:inline-block; background:#db2777; color:#ffffff; text-decoration:none; font-weight:700; font-size:14.5px; padding:12px 22px; border-radius:12px;">
              Choose new password
            </a>
          </p>
          <p style="margin:0; font-size:12.5px; line-height:1.5; color:#8c4b64;">
            If you didn't ask to reset your password, you can safely ignore this email.
          </p>
        </div>
      </div>
    `,
  });

  return { delivered: true, mode: "smtp" };
}
