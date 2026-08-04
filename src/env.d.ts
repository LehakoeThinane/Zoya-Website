/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

type BridgeEnv = {
  BFP_API_URL: string;
  BFP_API_KEY: string;
  PAYFAST_MERCHANT_ID: string;
  PAYFAST_MERCHANT_KEY: string;
  PAYFAST_PASSPHRASE: string;
  PAYFAST_MODE: "sandbox" | "live";
  TURNSTILE_SITE_KEY: string;
  TURNSTILE_SECRET_KEY: string;
  EMAIL_API_KEY: string;
  EMAIL_FROM: string;
  OPS_ALERT_EMAIL: string;
  SENTRY_DSN: string;
};

type Runtime = import("@astrojs/cloudflare").Runtime<BridgeEnv>;

declare namespace App {
  interface Locals extends Runtime {}
}
