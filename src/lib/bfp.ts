// BiznizFlowPilot client: the one system of record. Every Bridge route
// goes through here rather than calling BFP's HTTP API directly, so
// auth, retries, and the base URL live in exactly one place.

export interface BfpEnv {
  BFP_API_URL: string;
  BFP_API_KEY: string;
}

export interface CreateLeadInput {
  source: "consultation" | "corporate";
  name: string;
  email: string;
  phone?: string;
  message?: string;
  companyName?: string;
  teamSize?: number;
}

export interface CreateLeadResult {
  leadId: string;
}

export interface ProvisionClientInput {
  paymentId: string;
  name: string;
  email: string;
  courseId: string;
}

export interface ProvisionClientResult {
  clientId: string;
  portalInviteToken: string;
}

async function bfpFetch(env: BfpEnv, path: string, init: RequestInit): Promise<Response> {
  return fetch(`${env.BFP_API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.BFP_API_KEY}`,
      ...init.headers,
    },
  });
}

// Retries transient failures with exponential backoff (1s, 4s, 10s) per
// the Bridge spec: this is for BFP-side outages, not for validation
// errors, which should never be retried.
async function withRetry<T>(fn: () => Promise<T>, delaysMs = [1000, 4000, 10000]): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= delaysMs.length; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const delay = delaysMs[attempt];
      if (delay === undefined) break;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

export async function createLead(env: BfpEnv, input: CreateLeadInput): Promise<CreateLeadResult> {
  const response = await bfpFetch(env, "/leads", {
    method: "POST",
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    throw new Error(`BFP createLead failed: ${response.status}`);
  }

  return response.json();
}

// Looks up an existing client by PayFast payment id: the idempotency
// check that must run before any provisioning write. See Bridge spec:
// "does a client/enrollment record already reference this pf_payment_id?"
export async function findClientByPaymentId(env: BfpEnv, paymentId: string): Promise<{ clientId: string } | null> {
  const response = await bfpFetch(env, `/clients?paymentId=${encodeURIComponent(paymentId)}`, {
    method: "GET",
  });

  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`BFP findClientByPaymentId failed: ${response.status}`);

  return response.json();
}

export async function provisionClient(env: BfpEnv, input: ProvisionClientInput): Promise<ProvisionClientResult> {
  return withRetry(async () => {
    const response = await bfpFetch(env, "/clients/provision", {
      method: "POST",
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      throw new Error(`BFP provisionClient failed: ${response.status}`);
    }

    return response.json();
  });
}
