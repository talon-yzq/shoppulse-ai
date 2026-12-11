"use server";

import { z } from "zod";

import { signIn, signOut } from "@/lib/auth";

const oauthProviderSchema = z.enum(["github", "google"]);

function resolveSafeRedirectPath(rawRedirect: string | undefined): string {
  if (!rawRedirect) {
    return "/dashboard";
  }

  if (rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")) {
    return rawRedirect;
  }

  return "/dashboard";
}

export async function signInWithOAuthAction(
  provider: "github" | "google",
  callbackUrl?: string,
): Promise<void> {
  const validatedProvider = oauthProviderSchema.parse(provider);
  const redirectTo = resolveSafeRedirectPath(callbackUrl);

  await signIn(validatedProvider, { redirectTo });
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/" });
}
