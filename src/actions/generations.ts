"use server";

import { revalidatePath } from "next/cache";
import { and, count, desc, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { generations, type Generation } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import {
  createGenerationNoteSchema,
  generationIdSchema,
  type CreateGenerationNoteInput,
} from "@/lib/validations/store-profile";
import type { ActionResult } from "@/types/action";
import type { GenerationItem } from "@/types/dashboard";

const generationHistoryFilterSchema = z.enum([
  "all",
  "seo_diagnostic",
  "rag_qa",
  "chat",
]);

export type GenerationHistoryFilter = z.infer<
  typeof generationHistoryFilterSchema
>;

const getGenerationsSchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(50).default(5),
  filter: generationHistoryFilterSchema.default("all"),
});

export interface GenerationsPage {
  items: GenerationItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasMore: boolean;
}

export async function createGenerationDraftAction(
  input: CreateGenerationNoteInput,
): Promise<ActionResult<Generation>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Please sign in to save a diagnostic draft." };
  }

  const parsed = createGenerationNoteSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid diagnostic input.",
    };
  }

  try {
    const [created] = await db
      .insert(generations)
      .values({
        userId: user.id,
        type: "seo_diagnostic",
        sourceUrl: parsed.data.sourceUrl,
        prompt: parsed.data.prompt,
        result: {
          status: "queued",
          summary: "Saved diagnostic request ready for AI analysis.",
        },
        creditsUsed: 0,
      })
      .returning();

    if (!created) {
      return { success: false, error: "Failed to save diagnostic record." };
    }

    revalidatePath("/dashboard");
    return { success: true, data: created };
  } catch (error: unknown) {
    console.error("[createGenerationDraftAction]", error);
    return {
      success: false,
      error: "Unable to save diagnostic record right now. Please try again.",
    };
  }
}

export async function deleteGenerationAction(
  id: string,
): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Please sign in to delete generation history." };
  }

  const parsedId = generationIdSchema.safeParse(id);
  if (!parsedId.success) {
    return {
      success: false,
      error: parsedId.error.issues[0]?.message ?? "Invalid generation ID.",
    };
  }

  try {
    const [deleted] = await db
      .delete(generations)
      .where(
        and(eq(generations.id, parsedId.data), eq(generations.userId, user.id)),
      )
      .returning({ id: generations.id });

    if (!deleted) {
      return {
        success: false,
        error: "Generation record not found or already deleted.",
      };
    }

    revalidatePath("/dashboard");
    return { success: true, data: { id: deleted.id } };
  } catch (error: unknown) {
    console.error("[deleteGenerationAction]", error);
    return {
      success: false,
      error: "Unable to delete generation record right now. Please try again.",
    };
  }
}

export async function getGenerationsAction(input?: {
  page?: number;
  pageSize?: number;
  filter?: GenerationHistoryFilter;
}): Promise<ActionResult<GenerationsPage>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      error: "Please sign in to view generation history.",
    };
  }

  const parsed = getGenerationsSchema.safeParse(input ?? {});
  if (!parsed.success) {
    return { success: false, error: "Invalid pagination parameters." };
  }

  const { page, pageSize, filter } = parsed.data;
  const whereClause =
    filter === "all"
      ? eq(generations.userId, user.id)
      : and(eq(generations.userId, user.id), eq(generations.type, filter));

  try {
    const [rows, countRows] = await Promise.all([
      db
        .select()
        .from(generations)
        .where(whereClause)
        .orderBy(desc(generations.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize),
      db.select({ total: count() }).from(generations).where(whereClause),
    ]);

    const total = countRows[0]?.total ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const items: GenerationItem[] = rows.map((row) => ({
      id: row.id,
      type: row.type,
      sourceUrl: row.sourceUrl,
      prompt: row.prompt,
      result: row.result,
      creditsUsed: row.creditsUsed,
      createdAt: row.createdAt.toISOString(),
    }));

    return {
      success: true,
      data: {
        items,
        total,
        page,
        pageSize,
        totalPages,
        hasMore: page < totalPages,
      },
    };
  } catch (error: unknown) {
    console.error("[getGenerationsAction]", error);
    return {
      success: false,
      error: "Unable to load generation history right now. Please try again.",
    };
  }
}
