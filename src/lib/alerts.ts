// Dead-letter + alert path. This fires only when a payment has already
// cleared but provisioning couldn't complete after retries: the one
// failure mode that must never drop silently (it's the exact "falls
// through the cracks" moment the whole BE HEARD OS pitch exists to close).
//
// Stubbed as a console.error + fetch to an email API today. Wire up
// Sentry (SENTRY_DSN) and the real email provider before launch. See
// EMAIL_API_KEY / OPS_ALERT_EMAIL in .env.example.

export interface AlertEnv {
  OPS_ALERT_EMAIL: string;
  EMAIL_API_KEY: string;
  EMAIL_FROM: string;
  SENTRY_DSN?: string;
}

export async function sendDeadLetterAlert(
  env: AlertEnv,
  context: { paymentId: string; reason: string; payload: unknown }
): Promise<void> {
  console.error("DEAD LETTER: payment confirmed but provisioning failed", context);

  if (!env.EMAIL_API_KEY || !env.OPS_ALERT_EMAIL) {
    console.warn("sendDeadLetterAlert: EMAIL_API_KEY / OPS_ALERT_EMAIL not configured, alert not sent");
    return;
  }

  // Replace with the real transactional email provider call (Resend/Postmark).
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.EMAIL_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: env.OPS_ALERT_EMAIL,
      subject: `[ALERT] Provisioning failed for payment ${context.paymentId}`,
      text: `Reason: ${context.reason}\n\nPayload:\n${JSON.stringify(context.payload, null, 2)}`,
    }),
  }).catch((err) => console.error("sendDeadLetterAlert: alert email failed to send", err));
}
