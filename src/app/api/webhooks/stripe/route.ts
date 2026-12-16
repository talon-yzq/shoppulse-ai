import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { eq, or, sql } from "drizzle-orm";
import type Stripe from "stripe";

import { db } from "@/db";
import { creditTransactions, users } from "@/db/schema";
import { getCreditPackById } from "@/lib/billing";
import { getStripeClient, getStripeWebhookSecret } from "@/lib/stripe";

function isPostgresUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  const candidate = error as { code?: unknown; cause?: { code?: unknown } };
  return candidate.code === "23505" || candidate.cause?.code === "23505";
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header." },
      { status: 400 },
    );
  }

  let event: Stripe.Event;
  try {
    const rawBody = await request.text();
    const stripe = getStripeClient();
    const webhookSecret = getStripeWebhookSecret();
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error: unknown) {
    console.error("[stripe-webhook] Signature verification failed:", error);
    return NextResponse.json(
      { error: "Invalid Stripe webhook signature." },
      { status: 400 },
    );
  }

  if (event.type !== "checkout.session.completed") {
    return NextResponse.json({ received: true, ignored: event.type });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  if (session.payment_status !== "paid") {
    return NextResponse.json({
      received: true,
      skipped: `payment_status=${session.payment_status}`,
    });
  }

  const userId = session.metadata?.userId ?? session.client_reference_id;
  const packId = session.metadata?.packId;
  const pack = packId ? getCreditPackById(packId) : undefined;

  if (!userId || !pack) {
    console.error("[stripe-webhook] Invalid checkout session metadata:", {
      eventId: event.id,
      sessionId: session.id,
      userId,
      packId,
    });
    return NextResponse.json(
      { error: "Invalid checkout session metadata." },
      { status: 400 },
    );
  }

  try {
    const outcome = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ id: creditTransactions.id })
        .from(creditTransactions)
        .where(
          or(
            eq(creditTransactions.stripeEventId, event.id),
            eq(creditTransactions.stripeSessionId, session.id),
          ),
        )
        .limit(1);

      if (existing) {
        return { duplicate: true as const };
      }

      const [updatedUser] = await tx
        .update(users)
        .set({
          credits: sql`${users.credits} + ${pack.credits}`,
          updatedAt: new Date(),
        })
        .where(eq(users.id, userId))
        .returning({ id: users.id, credits: users.credits });

      if (!updatedUser) {
        throw new Error(`User not found for Stripe top-up: ${userId}`);
      }

      await tx.insert(creditTransactions).values({
        userId: updatedUser.id,
        type: "stripe_topup",
        delta: pack.credits,
        balanceAfter: updatedUser.credits,
        amountCents: session.amount_total ?? pack.amountCents,
        currency: session.currency ?? pack.currency,
        packId: pack.id,
        stripeEventId: event.id,
        stripeSessionId: session.id,
        description: `Stripe Checkout top-up (+${pack.credits} credits)`,
      });

      return {
        duplicate: false as const,
        balanceAfter: updatedUser.credits,
      };
    });

    if (!outcome.duplicate) {
      revalidatePath("/dashboard");
    }

    return NextResponse.json({
      received: true,
      duplicate: outcome.duplicate,
    });
  } catch (error: unknown) {
    if (isPostgresUniqueViolation(error)) {
      return NextResponse.json({ received: true, duplicate: true });
    }

    console.error("[stripe-webhook] Failed to process credit top-up:", error);
    return NextResponse.json(
      { error: "Failed to process credit top-up." },
      { status: 500 },
    );
  }
}
