"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { z } from "zod";

import {
  LOCALE_COOKIE_NAME,
  SUPPORTED_LOCALES,
  type Locale,
} from "@/lib/i18n/config";
import type { ActionResult } from "@/types/action";

const localeSchema = z.enum(SUPPORTED_LOCALES);

export async function setLocaleAction(
  nextLocale: Locale,
): Promise<ActionResult<{ locale: Locale }>> {
  const parsed = localeSchema.safeParse(nextLocale);
  if (!parsed.success) {
    return { success: false, error: "Unsupported language." };
  }

  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE_NAME, parsed.data, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  revalidatePath("/", "layout");
  return { success: true, data: { locale: parsed.data } };
}
