import type { APIRoute } from "astro";
import { createLead } from "@/lib/bfp";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { jsonOk, jsonError } from "@/lib/http";

export const prerender = false;

interface RequestBody {
  companyName: string;
  contactName: string;
  email: string;
  phone?: string;
  teamSize?: string;
  message?: string;
  turnstileToken: string;
}

export const POST: APIRoute = async ({ request, locals }) => {
  const env = locals.runtime.env;
  const body = (await request.json().catch(() => null)) as RequestBody | null;

  if (!body?.companyName || !body?.contactName || !body?.email || !body?.turnstileToken) {
    return jsonError("validation_failed", "companyName, contactName, email, and turnstileToken are required.", 400);
  }

  const ip = request.headers.get("cf-connecting-ip") ?? undefined;
  const humanVerified = await verifyTurnstileToken(env, body.turnstileToken, ip);
  if (!humanVerified) {
    return jsonError("validation_failed", "Verification failed. Please try again.", 400);
  }

  try {
    const lead = await createLead(env, {
      source: "corporate",
      name: body.contactName,
      email: body.email,
      phone: body.phone,
      message: body.message,
      companyName: body.companyName,
      teamSize: body.teamSize ? Number(body.teamSize) : undefined,
    });

    return jsonOk({ leadId: lead.leadId, status: "received" }, 201);
  } catch (err) {
    console.error("lead/corporate: BFP createLead failed", err);
    return jsonError("bfp_unavailable", "Something went wrong. Please try again.", 502);
  }
};
