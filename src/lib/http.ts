// Shared response shape for every Bridge route. See the Bridge API spec:
// { "error": { "code": "...", "message": "..." } } on failure.

export type ErrorCode =
  | "validation_failed"
  | "invalid_signature"
  | "bfp_unavailable"
  | "rate_limited"
  | "duplicate_payment";

export function jsonOk(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function jsonError(code: ErrorCode, message: string, status: number): Response {
  return new Response(JSON.stringify({ error: { code, message } }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
