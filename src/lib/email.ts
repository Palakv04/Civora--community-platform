/**
 * CivicPulse Email Service
 * Uses nodemailer over SMTP. Configure via environment variables.
 *
 * Required env vars:
 *   SMTP_HOST       — e.g. smtp.gmail.com
 *   SMTP_PORT       — e.g. 587
 *   SMTP_USER       — your email address
 *   SMTP_PASS       — app password / API key
 *   EMAIL_FROM      — display address, e.g. "CivicPulse <no-reply@civicpulse.in>"
 *   NEXT_PUBLIC_BASE_URL — e.g. https://civicpulse.in (or http://localhost:3000)
 */

import nodemailer from 'nodemailer';

function createTransport() {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    throw new Error(
      'Email not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS in your .env file.'
    );
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export async function sendVerificationEmail(
  toEmail: string,
  toName: string,
  token: string
): Promise<void> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
  const verifyUrl = `${baseUrl}/verify-email?token=${token}`;
  const from = process.env.EMAIL_FROM || `"CivicPulse" <${process.env.SMTP_USER}>`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Verify your CivicPulse email</title>
</head>
<body style="margin:0;padding:0;background:#0f172a;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0f172a;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#1e293b;border-radius:16px;overflow:hidden;border:1px solid #334155;">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#16a34a,#15803d);padding:32px 40px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:700;letter-spacing:-0.5px;">🌿 CivicPulse</h1>
              <p style="margin:8px 0 0;color:#bbf7d0;font-size:14px;">AI-Powered Civic Management Platform</p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px;">
              <h2 style="margin:0 0 16px;color:#f1f5f9;font-size:22px;font-weight:600;">Verify your email address</h2>
              <p style="margin:0 0 12px;color:#94a3b8;font-size:15px;line-height:1.6;">
                Hi <strong style="color:#e2e8f0;">${toName}</strong>,
              </p>
              <p style="margin:0 0 28px;color:#94a3b8;font-size:15px;line-height:1.6;">
                Welcome to CivicPulse! Click the button below to verify your email address and activate your account.
              </p>
              <!-- CTA Button -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding:0 0 28px;">
                    <a href="${verifyUrl}"
                       style="display:inline-block;background:linear-gradient(135deg,#16a34a,#15803d);color:#ffffff;text-decoration:none;font-size:16px;font-weight:600;padding:14px 36px;border-radius:8px;letter-spacing:0.2px;">
                      ✅ Verify My Email
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 8px;color:#64748b;font-size:13px;">
                Or copy and paste this link into your browser:
              </p>
              <p style="margin:0 0 28px;word-break:break-all;">
                <a href="${verifyUrl}" style="color:#4ade80;font-size:13px;">${verifyUrl}</a>
              </p>
              <hr style="border:none;border-top:1px solid #334155;margin:0 0 24px;" />
              <p style="margin:0;color:#64748b;font-size:12px;line-height:1.6;">
                This link expires in <strong>24 hours</strong>. If you did not create a CivicPulse account, you can safely ignore this email.
              </p>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background:#0f172a;padding:20px 40px;text-align:center;">
              <p style="margin:0;color:#475569;font-size:12px;">
                © ${new Date().getFullYear()} CivicPulse. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
 </body>
</html>`;

  const text = `
Hi ${toName},

Welcome to CivicPulse! Please verify your email address by visiting the link below:

${verifyUrl}

This link expires in 24 hours.

If you did not create a CivicPulse account, ignore this email.

— The CivicPulse Team
`.trim();

  const transport = createTransport();
  await transport.sendMail({ from, to: toEmail, subject: 'Verify your CivicPulse email address', html, text });
}
