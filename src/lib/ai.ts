import "server-only";

import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";

import type { StoreProfile } from "@/db/schema";
import { env } from "@/lib/env";
import type { Locale } from "@/lib/i18n";

export const AI_CHAT_CREDIT_COST = 1;

const DEFAULT_AI_BASE_URL = "https://api.deepseek.com/v1";
const DEFAULT_AI_MODEL = "deepseek-chat";

export function isAiConfigured(): boolean {
  return Boolean(env.AI_API_KEY);
}

export function getAiModelName(): string {
  return env.AI_MODEL ?? DEFAULT_AI_MODEL;
}

export function getAiChatModel(): LanguageModel {
  const apiKey = env.AI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "AI_API_KEY is not configured. Add it to .env.local to enable AI chat.",
    );
  }

  const provider = createOpenAICompatible({
    name: "shoppulse-ai",
    apiKey,
    baseURL: env.AI_BASE_URL ?? DEFAULT_AI_BASE_URL,
  });

  return provider.chatModel(getAiModelName());
}

export function buildECommerceSystemPrompt(
  storeProfile: StoreProfile | null,
  locale: Locale,
): string {
  const languageDirective =
    locale === "zh"
      ? "Default to clear, concise Simplified Chinese unless the user explicitly writes in another language."
      : "Default to clear, concise English unless the user explicitly writes in another language.";

  const baseInstructions = [
    "You are ShopPulse AI, a senior Shopify e-commerce SEO strategist and conversion copywriting copilot.",
    "Give practical, structured, merchant-ready advice on Shopify product titles, meta descriptions, keyword opportunities, PDP conversion copy, and customer support FAQs.",
    "Use concise bullet points and concrete rewrite examples instead of generic filler.",
    languageDirective,
  ];

  if (!storeProfile) {
    return baseInstructions.join("\n");
  }

  const storeContext = [
    "",
    "Active merchant store context (tailor all advice and copy tone to this store):",
    `- Store Name: ${storeProfile.name}`,
    `- Store URL: ${storeProfile.storeUrl}`,
    `- Brand Tone: ${storeProfile.brandTone}`,
    `- Target Audience: ${storeProfile.targetAudience ?? "Not specified"}`,
  ];

  return [...baseInstructions, ...storeContext].join("\n");
}
