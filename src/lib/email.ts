// Transactional email: branded @buwa.co.za sends. Stubbed provider call;
// swap for Resend/Postmark. SPF/DKIM/DMARC on the sending domain is a
// prerequisite for this to land in inboxes, not an afterthought.

export interface EmailEnv {
  EMAIL_API_KEY: string;
  EMAIL_FROM: string;
}

export async function sendPortalInviteEmail(
  env: EmailEnv,
  input: { to: string; name: string; inviteToken: string; portalUrl: string }
): Promise<void> {
  const magicLink = `${input.portalUrl}?invite=${encodeURIComponent(input.inviteToken)}`;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.EMAIL_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM,
      to: input.to,
      subject: "Welcome to your BE HEARD portal",
      text: `Hi ${input.name},\n\nYour portal is ready: ${magicLink}\n\nSee you inside.`,
    }),
  });

  if (!response.ok) {
    throw new Error(`sendPortalInviteEmail failed: ${response.status}`);
  }
}
