import type { APIRoute } from "astro";
import { buildCheckoutUrl } from "@/lib/payfast";
import { verifyTurnstileToken } from "@/lib/turnstile";
import { jsonOk, jsonError } from "@/lib/http";

export const prerender = false;

// Course catalogue lives here rather than trusting a client-supplied price.
// The browser only ever sends a courseId, never an amount.
const COURSES: Record<string, { itemName: string; amount: string }> = {
  "be-heard-self-paced": { itemName: "BE HEARD Self-Paced Course", amount: "4999.00" },
};

interface RequestBody {
  name: string;
  email: string;
  courseId: string;
  turnstileToken: string;
}

export const POST: APIRoute = async ({ request, locals, url }) => {
  const env = locals.runtime.env;
  const body = (await request.json().catch(() => null)) as RequestBody | null;

  if (!body?.name || !body?.email || !body?.courseId || !body?.turnstileToken) {
    return jsonError("validation_failed", "name, email, courseId, and turnstileToken are required.", 400);
  }

  const course = COURSES[body.courseId];
  if (!course) {
    return jsonError("validation_failed", "Unknown courseId.", 400);
  }

  const ip = request.headers.get("cf-connecting-ip") ?? undefined;
  const humanVerified = await verifyTurnstileToken(env, body.turnstileToken, ip);
  if (!humanVerified) {
    return jsonError("validation_failed", "Verification failed. Please try again.", 400);
  }

  const checkoutUrl = buildCheckoutUrl(env, {
    amount: course.amount,
    itemName: course.itemName,
    name: body.name,
    email: body.email,
    returnUrl: new URL("/enrol/success", url.origin).toString(),
    cancelUrl: new URL("/enrol", url.origin).toString(),
    notifyUrl: new URL("/api/webhook/payfast", url.origin).toString(),
  });

  return jsonOk({ checkoutUrl });
};
