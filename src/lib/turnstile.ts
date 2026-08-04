// Cloudflare Turnstile verification: the bot-filtering layer on public
// forms. Public routes have no API key (see Bridge auth model), so this
// token check is the only gate before a submission reaches BFP.

export interface TurnstileEnv {
  TURNSTILE_SECRET_KEY: string;
}

export async function verifyTurnstileToken(env: TurnstileEnv, token: string, remoteIp?: string): Promise<boolean> {
  if (!token) return false;

  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token });
  if (remoteIp) body.set("remoteip", remoteIp);

  const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body,
  });

  const result = (await response.json()) as { success: boolean };
  return result.success === true;
}
