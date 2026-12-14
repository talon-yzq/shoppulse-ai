"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { generations, type Generation } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import {
  createGenerationNoteSchema,
  generationIdSchema,
  type CreateGenerationNoteInput,
} from "@/lib/validations/store-profile";
import type { ActionResult } from "@/types/action";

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
