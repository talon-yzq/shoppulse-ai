"use server";

import { z } from "zod";

import { getCurrentUser } from "@/lib/auth";
import {
  CREDIT_PACK_IDS,
  getCreditPackById,
  type CreditPackId,
} from "@/lib/billing";
import {
  getAppBaseUrl,
  getStripeClient,
  isStripeConfigured,
} from "@/lib/stripe";
import type { ActionResult } from "@/types/action";

const createCheckoutSchema = z.object({
  packId: z.enum(CREDIT_PACK_IDS),
});

export async function createCheckoutSessionAction(
  packId: CreditPackId,
): Promise<ActionResult<{ url: string }>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Please sign in to purchase credits." };
  }

  const parsed = createCheckoutSchema.safeParse({ packId });
  if (!parsed.success) {
    return { success: false, error: "Invalid credit pack selected." };
  }

  const pack = getCreditPackById(parsed.data.packId);
  if (!pack) {
    return { success: false, error: "Selected credit pack was not found." };
  }

  if (!isStripeConfigured()) {
    return {
      success: false,
      error: "Stripe billing is not configured in this environment yet.",
    };
  }

  try {
    const stripe = getStripeClient();
    const baseUrl = getAppBaseUrl();

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: user.email ?? undefined,
      client_reference_id: user.id,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: pack.currency,
            unit_amount: pack.amountCents,
            product_data: {
              name: `ShopPulse AI — ${pack.credits} Credits`,
              description: `One-time top-up of ${pack.credits} credits for SEO diagnostics and RAG Q&A.`,
            },
          },
        },
      ],
      metadata: {
        userId: user.id,
        packId: pack.id,
        credits: String(pack.credits),
      },
      success_url: `${baseUrl}/dashboard?billing=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/dashboard?billing=canceled`,
    });

    if (!session.url) {
      return {
        success: false,
        error: "Stripe did not return a checkout URL. Please try again.",
      };
    }

    return { success: true, data: { url: session.url } };
  } catch (error: unknown) {
    console.error("[createCheckoutSessionAction]", error);
    return {
      success: false,
      error: "Unable to start Stripe Checkout right now. Please try again.",
    };
  }
}
