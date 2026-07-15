import nodemailer from 'nodemailer';

/**
 * Email delivery. If SMTP_HOST is not configured, emails are logged to the
 * console instead of sent — so password reset and verification flows are fully
 * usable in local development without a mail provider.
 */

let transporter = null;

const getTransporter = () => {
  if (!process.env.SMTP_HOST) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
};

export const sendEmail = async ({ to, subject, html, text }) => {
  const tx = getTransporter();

  if (!tx) {
    console.log('\n[email:simulated] ------------------------------');
    console.log(`  To:      ${to}`);
    console.log(`  Subject: ${subject}`);
    console.log(`  Body:    ${text || html}`);
    console.log('--------------------------------------------\n');
    return { simulated: true };
  }

  return tx.sendMail({
    from: process.env.EMAIL_FROM || 'no-reply@musicstream.app',
    to,
    subject,
    text,
    html,
  });
};

export const sendPasswordResetEmail = (user, resetUrl) =>
  sendEmail({
    to: user.email,
    subject: 'Reset your Music Stream password',
    text: `Reset your password (valid 30 minutes): ${resetUrl}`,
    html: `
      <div style="font-family:Poppins,Arial,sans-serif;background:#121212;color:#fff;padding:32px;border-radius:12px">
        <h2 style="color:#1DB954;margin:0 0 12px">Reset your password</h2>
        <p>Hi ${user.name}, we got a request to reset your password.</p>
        <p style="margin:24px 0">
          <a href="${resetUrl}"
             style="background:#1DB954;color:#000;padding:12px 24px;border-radius:999px;
                    text-decoration:none;font-weight:600">Choose a new password</a>
        </p>
        <p style="color:#b3b3b3;font-size:13px">
          This link expires in 30 minutes. If you didn't ask for this, you can ignore this email.
        </p>
      </div>`,
  });

export const sendVerificationEmail = (user, verifyUrl) =>
  sendEmail({
    to: user.email,
    subject: 'Verify your Music Stream account',
    text: `Verify your account: ${verifyUrl}`,
    html: `
      <div style="font-family:Poppins,Arial,sans-serif;background:#121212;color:#fff;padding:32px;border-radius:12px">
        <h2 style="color:#1DB954;margin:0 0 12px">Welcome to Music Stream 🎧</h2>
        <p>Hi ${user.name}, confirm your email to finish setting up your account.</p>
        <p style="margin:24px 0">
          <a href="${verifyUrl}"
             style="background:#1DB954;color:#000;padding:12px 24px;border-radius:999px;
                    text-decoration:none;font-weight:600">Verify email</a>
        </p>
      </div>`,
  });
