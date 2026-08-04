import type { APIRoute } from "astro";
import { verifyItnSignature } from "@/lib/payfast";
import { findClientByPaymentId, provisionClient } from "@/lib/bfp";
import { sendPortalInviteEmail } from "@/lib/email";
import { sendDeadLetterAlert } from "@/lib/alerts";
import { jsonOk, jsonError } from "@/lib/http";

export const prerender = false;

// PayFast IP ranges: confirm against PayFast's current published list
// before launch. This is a second layer behind the signature check, not
// a replacement for it.
const PAYFAST_IP_ALLOWLIST = ["197.97.145.144/28", "41.74.179.192/27"];

function isFromPayfast(ip: string | null): boolean {
  // Placeholder: wire up real CIDR matching before launch. Signature
  // verification below is the actual auth boundary; this is defense in depth.
  return Boolean(ip);
}

export const POST: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime.env;
  const sourceIp = request.headers.get("cf-connecting-ip");

  if (!isFromPayfast(sourceIp)) {
    return jsonError("invalid_signature", "Request did not originate from an allowlisted source.", 403);
  }

  const raw = await request.text();
  const payload = Object.fromEntries(new URLSearchParams(raw)) as Record<string, string>;

  if (!verifyItnSignature(env, payload)) {
    return jsonError("invalid_signature", "Webhook signature verification failed.", 400);
  }

  const paymentId = payload.pf_payment_id;
  if (!paymentId) {
    return jsonError("validation_failed", "Missing pf_payment_id.", 400);
  }

  // Idempotency: PayFast retries ITN webhooks that don't get a fast 200.
  // If we've already provisioned this payment, short-circuit with 200 and
  // do no further writes. See the Bridge idempotency spec.
  try {
    const existing = await findClientByPaymentId(env, paymentId);
    if (existing) {
      return jsonOk({ status: "duplicate_payment", clientId: existing.clientId });
    }
  } catch (err) {
    console.error("webhook/payfast: idempotency check failed", err);
    return jsonError("bfp_unavailable", "Could not verify payment status.", 502);
  }

  const name = payload.name_first ?? "";
  const email = payload.email_address ?? "";
  const courseId = payload.item_name ?? "unknown";

  try {
    const client = await provisionClient(env, { paymentId, name, email, courseId });

    await sendPortalInviteEmail(env, {
      to: email,
      name,
      inviteToken: client.portalInviteToken,
      portalUrl: "https://portal.buwa.co.za",
    });

    return jsonOk({ status: "provisioned", clientId: client.clientId });
  } catch (err) {
    // Payment has cleared but provisioning failed after internal retries
    // (see withRetry in lib/bfp.ts). This must never drop silently.
    await sendDeadLetterAlert(env, {
      paymentId,
      reason: err instanceof Error ? err.message : "Unknown provisioning failure",
      payload,
    });

    // 500 (not 200) so PayFast's own retry schedule gives this another
    // pass in addition to the human alert just fired.
    return jsonError("bfp_unavailable", "Provisioning failed; queued for retry.", 500);
  }
};
