import "server-only";

import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";

import type { StoreProfile } from "@/db/schema";
import { env } from "@/lib/env";
import type { Locale } from "@/lib/i18n";
import type { ScrapedProductPage } from "@/lib/scraper";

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

export interface SeoDiagnosticPromptPair {
  system: string;
  prompt: string;
}

export function buildSeoDiagnosticPrompts(
  page: ScrapedProductPage,
  storeProfile: StoreProfile | null,
  locale: Locale,
): SeoDiagnosticPromptPair {
  const languageDirective =
    locale === "zh"
      ? "Write all human-readable string values (summary, recommended copy, reasons, keywords, categories, issues, recommendations, conversionTips) in clear, concise Simplified Chinese. Keep JSON keys and issue severity enum values ('high', 'medium', 'low') strictly in English."
      : "Write all human-readable string values in clear, concise English. Keep JSON keys and issue severity enum values ('high', 'medium', 'low') strictly in English.";

  const systemLines = [
    "You are ShopPulse AI, a senior Shopify & e-commerce technical SEO auditor and conversion rate strategist.",
    "Analyze the scraped product page data and respond with a single valid raw JSON object ONLY (no markdown code fences, no prose before or after the JSON).",
    languageDirective,
    "",
    "The JSON object MUST strictly match this exact schema:",
    "{",
    '  "overallScore": number (integer 0 to 100),',
    '  "summary": string (concise 2-sentence executive SEO verdict),',
    '  "pageTitle": { "current": string, "recommended": string (50-65 chars high-CTR SEO title), "reason": string },',
    '  "metaDescription": { "current": string, "recommended": string (140-160 chars with value prop + CTA), "reason": string },',
    '  "keywordOpportunities": string[] (3 to 8 high-intent primary & long-tail keywords),',
    '  "issues": [',
    '    { "severity": "high" | "medium" | "low", "category": string, "issue": string, "recommendation": string }',
    "  ] (2 to 6 concrete issues sorted by severity high -> medium -> low),",
    '  "conversionTips": string[] (2 to 4 actionable PDP conversion improvements)',
    "}",
    "",
    "Scoring guidance:",
    "- Evaluate title quality/length, meta description presence/CTA, H1/H2 structure, Product JSON-LD schema presence, image alt-text coverage, and product copy clarity/USP.",
    "- Base every observation strictly on the scraped evidence provided. Do not fabricate metrics or unseen page elements.",
  ];

  if (storeProfile) {
    systemLines.push(
      "",
      "Active merchant store context (align recommended copy and tone with this brand):",
      `- Store Name: ${storeProfile.name}`,
      `- Store URL: ${storeProfile.storeUrl}`,
      `- Brand Tone: ${storeProfile.brandTone}`,
      `- Target Audience: ${storeProfile.targetAudience ?? "Not specified"}`,
    );
  }

  const missingAltSummary =
    page.imageCount > 0
      ? `${page.imagesMissingAlt} missing alt out of ${page.imageCount} total images`
      : "0 images detected in HTML";

  const promptLines = [
    "Audit this e-commerce product page and output the diagnostic JSON:",
    "",
    `Target URL: ${page.finalUrl}`,
    `Extraction Method: ${page.scrapeMethod}`,
    `Page Title: ${page.title || "(Missing)"}`,
    `Meta Description: ${page.metaDescription || "(Missing)"}`,
    `Open Graph Title: ${page.ogTitle || "(Missing)"}`,
    `Open Graph Description: ${page.ogDescription || "(Missing)"}`,
    `Canonical URL: ${page.canonicalUrl || "(Missing)"}`,
    `H1 Headings (${page.h1Headings.length}): ${page.h1Headings.length > 0 ? page.h1Headings.join(" | ") : "(None)"}`,
    `H2 Headings (${page.h2Headings.length}): ${page.h2Headings.length > 0 ? page.h2Headings.join(" | ") : "(None)"}`,
    `Image Alt Coverage: ${missingAltSummary}`,
    `Product JSON-LD Schema Detected: ${page.hasProductSchema ? "Yes" : "No"}`,
  ];

  if (page.structuredDataSnippet) {
    promptLines.push(
      "",
      "Structured Data Snippet (truncated):",
      page.structuredDataSnippet,
    );
  }

  promptLines.push(
    "",
    "Extracted Product Page Text (truncated):",
    page.bodyText || "(No readable body text extracted)",
  );

  return {
    system: systemLines.join("\n"),
    prompt: promptLines.join("\n"),
  };
}
