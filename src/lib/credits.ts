import "server-only";

import { and, eq, gte, sql } from "drizzle-orm";

import { db } from "@/db";
import { creditTransactions, users } from "@/db/schema";

export type DeductCreditsResult =
  | { ok: true; balanceAfter: number }
  | { ok: false; reason: "insufficient_credits" };

export async function deductUserCredits(params: {
  userId: string;
  cost: number;
  description: string;
}): Promise<DeductCreditsResult> {
  const { userId, cost, description } = params;

  return db.transaction(async (tx) => {
    const [updatedUser] = await tx
      .update(users)
      .set({
        credits: sql`${users.credits} - ${cost}`,
        updatedAt: new Date(),
      })
      .where(and(eq(users.id, userId), gte(users.credits, cost)))
      .returning({ id: users.id, credits: users.credits });

    if (!updatedUser) {
      return { ok: false as const, reason: "insufficient_credits" as const };
    }

    await tx.insert(creditTransactions).values({
      userId: updatedUser.id,
      type: "ai_usage",
      delta: -cost,
      balanceAfter: updatedUser.credits,
      description,
    });

    return { ok: true as const, balanceAfter: updatedUser.credits };
  });
}

export async function refundUserCredits(params: {
  userId: string;
  amount: number;
  description: string;
}): Promise<number | null> {
  const { userId, amount, description } = params;

  return db.transaction(async (tx) => {
    const [updatedUser] = await tx
      .update(users)
      .set({
        credits: sql`${users.credits} + ${amount}`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning({ id: users.id, credits: users.credits });

    if (!updatedUser) {
      return null;
    }

    await tx.insert(creditTransactions).values({
      userId: updatedUser.id,
      type: "refund",
      delta: amount,
      balanceAfter: updatedUser.credits,
      description,
    });

    return updatedUser.credits;
  });
}
