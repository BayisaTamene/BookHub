import { env } from "../../config/env.js";

// Send a transactional email through the Resend API.
export async function sendPasswordResetEmail(
  recipient: string,
  resetUrl: string,
): Promise<void> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: [recipient],
      subject: "Reset your BookHub password",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto;">
          <h2>Reset your BookHub password</h2>
          <p>We received a request to reset your BookHub account password.</p>
          <p>
            <a href="${resetUrl}"
               style="display: inline-block; padding: 12px 20px; background: #2563eb; color: #ffffff; text-decoration: none; border-radius: 6px;">
              Reset Password
            </a>
          </p>
          <p>This link expires in 30 minutes and can only be used once.</p>
          <p>If you did not request a password reset, you can safely ignore this email.</p>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    // Avoid logging the API key, recipient, or reset URL.
    const errorDetails = await response.text();
    throw new Error(
      `Resend email delivery failed: ${response.status} ${errorDetails}`,
    );
  }
}
