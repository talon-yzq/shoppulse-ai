import "server-only";

import Stripe from "stripe";

import { env } from "@/lib/env";

const globalForStripe = globalThis as unknown as {
  stripeClient: Stripe | undefined;
};

export function isStripeConfigured(): boolean {
  return Boolean(env.STRIPE_SECRET_KEY);
}

export function getStripeClient(): Stripe {
  const secretKey = env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error(
      "STRIPE_SECRET_KEY is not configured. Add it to .env.local to enable Stripe Checkout.",
    );
  }

  if (!globalForStripe.stripeClient) {
    globalForStripe.stripeClient = new Stripe(secretKey, {
      typescript: true,
    });
  }

  return globalForStripe.stripeClient;
}

export function getStripeWebhookSecret(): string {
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new Error(
      "STRIPE_WEBHOOK_SECRET is not configured. Run `stripe listen` and add the signing secret to .env.local.",
    );
  }
  return webhookSecret;
}

export function getAppBaseUrl(): string {
  if (env.NEXT_PUBLIC_APP_URL) {
    return env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  return "http://localhost:3000";
}
