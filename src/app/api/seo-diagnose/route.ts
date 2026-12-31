import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { Output, streamText } from "ai";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { generations, storeProfiles, type StoreProfile } from "@/db/schema";
import {
  buildSeoDiagnosticPrompts,
  getAiChatModel,
  getAiModelName,
  isAiConfigured,
} from "@/lib/ai";
import { getCurrentUser } from "@/lib/auth";
import { deductUserCredits, refundUserCredits } from "@/lib/credits";
import type { Locale } from "@/lib/i18n/config";
import {
  buildRateLimitHeaders,
  checkRateLimit,
  createRateLimitErrorResponse,
  getClientIp,
} from "@/lib/ratelimit";
import {
  scrapeProductPage,
  ScraperError,
  type ScrapedProductPage,
} from "@/lib/scraper";
import {
  SEO_DIAGNOSTIC_CREDIT_COST,
  seoDiagnoseRequestSchema,
  seoDiagnosticSchema,
} from "@/lib/validations/seo-diagnostic";

export const maxDuration = 60;

function extractJsonText(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fencedMatch && fencedMatch[1]) {
    return fencedMatch[1].trim();
  }
  return trimmed;
}

export async function POST(request: NextRequest): Promise<Response> {
  const clientIp = getClientIp(request);
  const ipLimit = await checkRateLimit({
    tier: "ip_burst",
    identifier: `ip:${clientIp}`,
  });
  if (!ipLimit.allowed) {
    return createRateLimitErrorResponse(ipLimit);
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to run an SEO diagnostic." },
      { status: 401 },
    );
  }

  if (!isAiConfigured()) {
    return NextResponse.json(
      {
        error:
          "AI service is not configured yet. Add AI_API_KEY to .env.local.",
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsedRequest = seoDiagnoseRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    const firstIssue = parsedRequest.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Invalid SEO diagnostic request." },
      { status: 400 },
    );
  }

  const { url, storeProfileId } = parsedRequest.data;
  const locale: Locale = parsedRequest.data.locale ?? "en";

  const userLimit = await checkRateLimit({
    tier: "seo_diagnose",
    identifier: `user:${user.id}`,
  });
  if (!userLimit.allowed) {
    return createRateLimitErrorResponse(userLimit, locale);
  }

  let selectedStore: StoreProfile | null = null;
  if (storeProfileId) {
    const [store] = await db
      .select()
      .from(storeProfiles)
      .where(
        and(
          eq(storeProfiles.id, storeProfileId),
          eq(storeProfiles.userId, user.id),
        ),
      )
      .limit(1);

    selectedStore = store ?? null;
  }

  // Scrape BEFORE deducting credits so unreachable/SSRF URLs never cost the user anything.
  let scrapedPage: ScrapedProductPage;
  try {
    scrapedPage = await scrapeProductPage(url);
  } catch (error: unknown) {
    if (error instanceof ScraperError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode },
      );
    }

    console.error("[api/seo-diagnose] Unexpected scrape failure:", error);
    return NextResponse.json(
      { error: "Unable to fetch the target product page." },
      { status: 422 },
    );
  }

  let displayHost = scrapedPage.finalUrl;
  try {
    const parsedUrl = new URL(scrapedPage.finalUrl);
    displayHost = `${parsedUrl.hostname}${parsedUrl.pathname}`;
  } catch {
    // Keep finalUrl fallback
  }

  const deduction = await deductUserCredits({
    userId: user.id,
    cost: SEO_DIAGNOSTIC_CREDIT_COST,
    description: `SEO Diagnostic: ${displayHost.slice(0, 80)}`,
  });

  if (!deduction.ok) {
    return NextResponse.json(
      {
        error:
          "Insufficient credits. An SEO diagnostic requires 2 credits. Please top up to continue.",
        code: "INSUFFICIENT_CREDITS",
      },
      { status: 402 },
    );
  }

  try {
    const modelName = getAiModelName();
    const { system, prompt } = buildSeoDiagnosticPrompts(
      scrapedPage,
      selectedStore,
      locale,
    );

    const result = streamText({
      model: getAiChatModel(),
      output: Output.object({ schema: seoDiagnosticSchema }),
      temperature: 0.3,
      system,
      prompt,
      onFinish: async ({ text }) => {
        const cleanedJson = extractJsonText(text);
        let parsedJson: unknown;
        try {
          parsedJson = cleanedJson ? JSON.parse(cleanedJson) : null;
        } catch {
          parsedJson = null;
        }

        const validated = seoDiagnosticSchema.safeParse(parsedJson);
        if (!validated.success) {
          console.error(
            "[api/seo-diagnose] Model output failed schema validation:",
            validated.error.issues,
          );
          await refundUserCredits({
            userId: user.id,
            amount: SEO_DIAGNOSTIC_CREDIT_COST,
            description: "Refund for invalid SEO diagnostic output",
          });
          revalidatePath("/dashboard");
          return;
        }

        const resultPayload: Record<string, unknown> = {
          diagnostic: validated.data,
          scraped: {
            title: scrapedPage.title,
            metaDescription: scrapedPage.metaDescription,
            h1Count: scrapedPage.h1Headings.length,
            imageCount: scrapedPage.imageCount,
            imagesMissingAlt: scrapedPage.imagesMissingAlt,
            hasProductSchema: scrapedPage.hasProductSchema,
            scrapeMethod: scrapedPage.scrapeMethod,
          },
          model: modelName,
          storeProfileId: selectedStore?.id ?? null,
          storeName: selectedStore?.name ?? null,
        };

        try {
          await db.insert(generations).values({
            userId: user.id,
            type: "seo_diagnostic",
            sourceUrl: scrapedPage.finalUrl,
            prompt: (scrapedPage.title || scrapedPage.finalUrl).slice(0, 500),
            result: resultPayload,
            creditsUsed: SEO_DIAGNOSTIC_CREDIT_COST,
          });
          revalidatePath("/dashboard");
        } catch (dbError: unknown) {
          console.error(
            "[api/seo-diagnose] Failed to persist SEO diagnostic:",
            dbError,
          );
        }
      },
    });

    return result.toTextStreamResponse({
      headers: buildRateLimitHeaders(userLimit),
    });
  } catch (error: unknown) {
    console.error("[api/seo-diagnose] Failed to initialize AI stream:", error);
    Sentry.captureException(error, {
      tags: { route: "/api/seo-diagnose", stage: "init" },
    });
    await refundUserCredits({
      userId: user.id,
      amount: SEO_DIAGNOSTIC_CREDIT_COST,
      description: "Refund for failed SEO diagnostic initialization",
    });
    revalidatePath("/dashboard");

    return NextResponse.json(
      {
        error:
          "Unable to reach the AI model right now. Your 2 credits were refunded.",
      },
      { status: 502 },
    );
  }
}
