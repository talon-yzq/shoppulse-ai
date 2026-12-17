"use server";

import { and, count, desc, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { creditTransactions } from "@/db/schema";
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
import type { CreditTransactionItem } from "@/types/dashboard";

const createCheckoutSchema = z.object({
  packId: z.enum(CREDIT_PACK_IDS),
});

const creditHistoryFilterSchema = z.enum([
  "all",
  "stripe_topup",
  "ai_usage",
  "signup_bonus",
  "refund",
]);

export type CreditHistoryFilter = z.infer<typeof creditHistoryFilterSchema>;

const getCreditTransactionsSchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(50).default(15),
  filter: creditHistoryFilterSchema.default("all"),
});

export interface CreditTransactionsPage {
  items: CreditTransactionItem[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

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

export async function getCreditTransactionsAction(input?: {
  page?: number;
  pageSize?: number;
  filter?: CreditHistoryFilter;
}): Promise<ActionResult<CreditTransactionsPage>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      error: "Please sign in to view credit transaction history.",
    };
  }

  const parsed = getCreditTransactionsSchema.safeParse(input ?? {});
  if (!parsed.success) {
    return { success: false, error: "Invalid query parameters." };
  }

  const { page, pageSize, filter } = parsed.data;
  const whereClause =
    filter === "all"
      ? eq(creditTransactions.userId, user.id)
      : and(
          eq(creditTransactions.userId, user.id),
          eq(creditTransactions.type, filter),
        );

  try {
    const [rows, countRows] = await Promise.all([
      db
        .select()
        .from(creditTransactions)
        .where(whereClause)
        .orderBy(desc(creditTransactions.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      db
        .select({ total: count() })
        .from(creditTransactions)
        .where(whereClause),
    ]);

    const total = countRows[0]?.total ?? 0;
    const items: CreditTransactionItem[] = rows.map((row) => ({
      id: row.id,
      type: row.type,
      delta: row.delta,
      balanceAfter: row.balanceAfter,
      amountCents: row.amountCents,
      currency: row.currency,
      packId: row.packId,
      description: row.description,
      createdAt: row.createdAt.toISOString(),
    }));

    return {
      success: true,
      data: {
        items,
        total,
        page,
        pageSize,
        hasMore: page * pageSize < total,
      },
    };
  } catch (error: unknown) {
    console.error("[getCreditTransactionsAction]", error);
    return {
      success: false,
      error: "Unable to load credit history right now. Please try again.",
    };
  }
}
