import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { generations, storeProfiles, type StoreProfile } from "@/db/schema";
import {
  AI_CHAT_CREDIT_COST,
  buildECommerceSystemPrompt,
  getAiChatModel,
  getAiModelName,
  isAiConfigured,
} from "@/lib/ai";
import { getCurrentUser } from "@/lib/auth";
import { deductUserCredits, refundUserCredits } from "@/lib/credits";
import { SUPPORTED_LOCALES, type Locale } from "@/lib/i18n/config";
import {
  buildRateLimitHeaders,
  checkRateLimit,
  createRateLimitErrorResponse,
  getClientIp,
} from "@/lib/ratelimit";

export const maxDuration = 60;

const chatRequestSchema = z.object({
  conversationId: z.uuid().optional(),
  messages: z.array(z.custom<UIMessage>()).min(1).max(40),
  storeProfileId: z.uuid().nullable().optional(),
  locale: z.enum(SUPPORTED_LOCALES).optional(),
});

interface TranscriptMessage {
  role: "user" | "assistant";
  text: string;
}

function extractMessageText(message: UIMessage): string {
  return (message.parts ?? [])
    .filter(
      (part): part is { type: "text"; text: string } =>
        part.type === "text" && typeof part.text === "string",
    )
    .map((part) => part.text.trim())
    .filter((text) => text.length > 0)
    .join("\n");
}

function buildTranscript(
  messages: UIMessage[],
  latestAssistantReply: string,
): TranscriptMessage[] {
  const transcript: TranscriptMessage[] = [];

  for (const message of messages) {
    if (message.role !== "user" && message.role !== "assistant") {
      continue;
    }
    const text = extractMessageText(message);
    if (text.length > 0) {
      transcript.push({ role: message.role, text });
    }
  }

  transcript.push({ role: "assistant", text: latestAssistantReply });
  return transcript;
}

function extractLatestUserPrompt(messages: UIMessage[]): string {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message?.role !== "user") {
      continue;
    }

    const text = extractMessageText(message);
    if (text.length > 0) {
      return text;
    }
  }

  return "";
}

function extractFirstUserPrompt(messages: UIMessage[]): string {
  for (const message of messages) {
    if (message.role !== "user") {
      continue;
    }
    const text = extractMessageText(message);
    if (text.length > 0) {
      return text;
    }
  }

  return "";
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
      { error: "Please sign in to use ShopPulse AI chat." },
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

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid chat request payload." },
      { status: 400 },
    );
  }

  const { conversationId, messages, storeProfileId } = parsed.data;
  const locale: Locale = parsed.data.locale ?? "en";
  const latestPrompt = extractLatestUserPrompt(messages);
  const firstPrompt = extractFirstUserPrompt(messages) || latestPrompt;

  if (!latestPrompt) {
    return NextResponse.json(
      { error: "Message cannot be empty." },
      { status: 400 },
    );
  }

  const userLimit = await checkRateLimit({
    tier: "ai_chat",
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

  const promptPreview =
    latestPrompt.length > 80
      ? `${latestPrompt.slice(0, 80)}...`
      : latestPrompt;

  const deduction = await deductUserCredits({
    userId: user.id,
    cost: AI_CHAT_CREDIT_COST,
    description: `AI Copilot chat: ${promptPreview}`,
  });

  if (!deduction.ok) {
    return NextResponse.json(
      {
        error: "Insufficient credits. Please top up to continue chatting.",
        code: "INSUFFICIENT_CREDITS",
      },
      { status: 402 },
    );
  }

  try {
    const modelMessages = await convertToModelMessages(messages);
    const modelName = getAiModelName();

    const result = streamText({
      model: getAiChatModel(),
      system: buildECommerceSystemPrompt(selectedStore, locale),
      messages: modelMessages,
      onFinish: async ({ text }) => {
        const cleanedReply = text.trim();
        if (!cleanedReply) {
          await refundUserCredits({
            userId: user.id,
            amount: AI_CHAT_CREDIT_COST,
            description: "Refund for empty AI chat response",
          });
          revalidatePath("/dashboard");
          return;
        }

        const transcript = buildTranscript(messages, cleanedReply);
        const resultPayload: Record<string, unknown> = {
          reply: cleanedReply,
          messages: transcript,
          model: modelName,
          storeProfileId: selectedStore?.id ?? null,
          storeName: selectedStore?.name ?? null,
        };

        try {
          if (conversationId) {
            const [existing] = await db
              .select({ id: generations.id, userId: generations.userId })
              .from(generations)
              .where(eq(generations.id, conversationId))
              .limit(1);

            if (existing && existing.userId === user.id) {
              await db
                .update(generations)
                .set({
                  sourceUrl: selectedStore?.storeUrl ?? null,
                  result: resultPayload,
                  creditsUsed: sql`${generations.creditsUsed} + ${AI_CHAT_CREDIT_COST}`,
                })
                .where(
                  and(
                    eq(generations.id, conversationId),
                    eq(generations.userId, user.id),
                  ),
                );
              revalidatePath("/dashboard");
              return;
            }

            if (!existing) {
              await db.insert(generations).values({
                id: conversationId,
                userId: user.id,
                type: "chat",
                sourceUrl: selectedStore?.storeUrl ?? null,
                prompt: firstPrompt.slice(0, 500),
                result: resultPayload,
                creditsUsed: AI_CHAT_CREDIT_COST,
              });
              revalidatePath("/dashboard");
              return;
            }
          }

          await db.insert(generations).values({
            userId: user.id,
            type: "chat",
            sourceUrl: selectedStore?.storeUrl ?? null,
            prompt: firstPrompt.slice(0, 500),
            result: resultPayload,
            creditsUsed: AI_CHAT_CREDIT_COST,
          });
          revalidatePath("/dashboard");
        } catch (dbError: unknown) {
          console.error("[api/chat] Failed to persist chat generation:", dbError);
        }
      },
    });

    return result.toUIMessageStreamResponse({
      headers: buildRateLimitHeaders(userLimit),
      onError: (streamError) => {
        console.error("[api/chat] Stream error:", streamError);
        Sentry.captureException(streamError, {
          tags: { route: "/api/chat", stage: "stream" },
        });
        return "AI response interrupted. Please try again.";
      },
    });
  } catch (error: unknown) {
    console.error("[api/chat] Failed to initialize AI stream:", error);
    Sentry.captureException(error, {
      tags: { route: "/api/chat", stage: "init" },
    });
    await refundUserCredits({
      userId: user.id,
      amount: AI_CHAT_CREDIT_COST,
      description: "Refund for failed AI chat initialization",
    });
    revalidatePath("/dashboard");

    return NextResponse.json(
      {
        error:
          "Unable to reach the AI model right now. Your credit was refunded.",
      },
      { status: 502 },
    );
  }
}
