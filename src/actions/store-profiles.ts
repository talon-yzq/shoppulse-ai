"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { storeProfiles, type StoreProfile } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import {
  storeProfileIdSchema,
  storeProfileInputSchema,
  updateStoreProfileInputSchema,
  type StoreProfileFormInput,
} from "@/lib/validations/store-profile";
import type { ActionResult } from "@/types/action";

export async function createStoreProfileAction(
  input: StoreProfileFormInput,
): Promise<ActionResult<StoreProfile>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Please sign in to create a store profile." };
  }

  const parsed = storeProfileInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid store profile data.",
    };
  }

  try {
    const [created] = await db
      .insert(storeProfiles)
      .values({
        userId: user.id,
        name: parsed.data.name,
        storeUrl: parsed.data.storeUrl,
        brandTone: parsed.data.brandTone,
        targetAudience: parsed.data.targetAudience,
      })
      .returning();

    if (!created) {
      return { success: false, error: "Failed to save store profile." };
    }

    revalidatePath("/dashboard");
    return { success: true, data: created };
  } catch (error: unknown) {
    console.error("[createStoreProfileAction]", error);
    return {
      success: false,
      error: "Unable to create store profile right now. Please try again.",
    };
  }
}

export async function updateStoreProfileAction(
  input: StoreProfileFormInput & { id: string },
): Promise<ActionResult<StoreProfile>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Please sign in to update a store profile." };
  }

  const parsed = updateStoreProfileInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid store profile data.",
    };
  }

  try {
    const [updated] = await db
      .update(storeProfiles)
      .set({
        name: parsed.data.name,
        storeUrl: parsed.data.storeUrl,
        brandTone: parsed.data.brandTone,
        targetAudience: parsed.data.targetAudience,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(storeProfiles.id, parsed.data.id),
          eq(storeProfiles.userId, user.id),
        ),
      )
      .returning();

    if (!updated) {
      return {
        success: false,
        error: "Store profile not found or you do not have permission to edit it.",
      };
    }

    revalidatePath("/dashboard");
    return { success: true, data: updated };
  } catch (error: unknown) {
    console.error("[updateStoreProfileAction]", error);
    return {
      success: false,
      error: "Unable to update store profile right now. Please try again.",
    };
  }
}

export async function deleteStoreProfileAction(
  id: string,
): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Please sign in to delete a store profile." };
  }

  const parsedId = storeProfileIdSchema.safeParse(id);
  if (!parsedId.success) {
    return {
      success: false,
      error: parsedId.error.issues[0]?.message ?? "Invalid store profile ID.",
    };
  }

  try {
    const [deleted] = await db
      .delete(storeProfiles)
      .where(
        and(
          eq(storeProfiles.id, parsedId.data),
          eq(storeProfiles.userId, user.id),
        ),
      )
      .returning({ id: storeProfiles.id });

    if (!deleted) {
      return {
        success: false,
        error: "Store profile not found or already deleted.",
      };
    }

    revalidatePath("/dashboard");
    return { success: true, data: { id: deleted.id } };
  } catch (error: unknown) {
    console.error("[deleteStoreProfileAction]", error);
    return {
      success: false,
      error: "Unable to delete store profile right now. Please try again.",
    };
  }
}
