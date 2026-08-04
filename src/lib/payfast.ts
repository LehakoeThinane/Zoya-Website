// PayFast checkout + ITN (webhook) signing.
//
// PayFast's signature scheme is MD5 over the URL-encoded parameter string.
// Cloudflare Workers' native Web Crypto (SubtleCrypto) does not implement
// MD5, only the SHA family, so this uses `js-md5` (pure JS, runs fine in
// a V8 isolate) rather than Node's `crypto` module, which Workers also
// doesn't provide without nodejs_compat. This is the same class of runtime
// constraint flagged during the hosting decision for the BFP SDK, worth
// re-checking if PayFast ever changes their signing algorithm.
import { md5 } from "js-md5";

export interface PayfastEnv {
  PAYFAST_MERCHANT_ID: string;
  PAYFAST_MERCHANT_KEY: string;
  PAYFAST_PASSPHRASE: string;
  PAYFAST_MODE: "sandbox" | "live";
}

const PAYFAST_HOST = {
  sandbox: "https://sandbox.payfast.co.za/eng/process",
  live: "https://www.payfast.co.za/eng/process",
} as const;

function buildSignatureBase(params: Record<string, string>, passphrase: string): string {
  const encoded = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== "")
    .map(([key, value]) => `${key}=${encodeURIComponent(value.trim()).replace(/%20/g, "+")}`)
    .join("&");

  return passphrase ? `${encoded}&passphrase=${encodeURIComponent(passphrase.trim()).replace(/%20/g, "+")}` : encoded;
}

export function buildCheckoutUrl(
  env: PayfastEnv,
  input: { amount: string; itemName: string; email: string; name: string; returnUrl: string; cancelUrl: string; notifyUrl: string }
): string {
  const params: Record<string, string> = {
    merchant_id: env.PAYFAST_MERCHANT_ID,
    merchant_key: env.PAYFAST_MERCHANT_KEY,
    return_url: input.returnUrl,
    cancel_url: input.cancelUrl,
    notify_url: input.notifyUrl,
    name_first: input.name,
    email_address: input.email,
    amount: input.amount,
    item_name: input.itemName,
  };

  const signature = md5(buildSignatureBase(params, env.PAYFAST_PASSPHRASE));
  const query = new URLSearchParams({ ...params, signature }).toString();

  return `${PAYFAST_HOST[env.PAYFAST_MODE]}?${query}`;
}

// Verifies an inbound ITN payload against PayFast's signature. This is the
// actual authentication for the webhook route. HTTPS is just transport,
// per the Bridge auth model (three trust boundaries, never conflate them).
export function verifyItnSignature(env: PayfastEnv, payload: Record<string, string>): boolean {
  const { signature, ...rest } = payload;
  if (!signature) return false;

  const expected = md5(buildSignatureBase(rest, env.PAYFAST_PASSPHRASE));
  return expected === signature;
}
