import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { and, count, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import {
  documentChunks,
  generations,
  storeProfiles,
  type StoreProfile,
} from "@/db/schema";
import { getAiChatModel, getAiModelName, isAiConfigured } from "@/lib/ai";
import { getCurrentUser } from "@/lib/auth";
import { deductUserCredits, refundUserCredits } from "@/lib/credits";
import { SUPPORTED_LOCALES, type Locale } from "@/lib/i18n/config";
import {
  buildRagSystemPrompt,
  getEmbeddingModelName,
  isEmbeddingConfigured,
  searchKnowledgeChunks,
} from "@/lib/rag";
import {
  buildRateLimitHeaders,
  checkRateLimit,
  createRateLimitErrorResponse,
  getClientIp,
} from "@/lib/ratelimit";
import {
  RAG_QA_CREDIT_COST,
  type RagCitation,
  type RagMessageMetadata,
} from "@/lib/validations/knowledge";

export const maxDuration = 60;

const ragRequestSchema = z.object({
  messages: z.array(z.custom<UIMessage>()).min(1).max(20),
  storeProfileId: z.uuid().nullable().optional(),
  locale: z.enum(SUPPORTED_LOCALES).optional(),
});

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

function extractLatestUserQuestion(messages: UIMessage[]): string {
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
      { error: "Please sign in to query your RAG knowledge base." },
      { status: 401 },
    );
  }

  if (!isAiConfigured() || !isEmbeddingConfigured()) {
    return NextResponse.json(
      {
        error:
          "AI chat or Embedding service is not configured yet. Check AI_API_KEY and EMBEDDING_API_KEY in .env.local.",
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

  const parsed = ragRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid RAG request payload." },
      { status: 400 },
    );
  }

  const { messages, storeProfileId } = parsed.data;
  const locale: Locale = parsed.data.locale ?? "en";
  const latestQuestion = extractLatestUserQuestion(messages);

  if (!latestQuestion) {
    return NextResponse.json(
      { error: "Question cannot be empty." },
      { status: 400 },
    );
  }

  const userLimit = await checkRateLimit({
    tier: "rag_qa",
    identifier: `user:${user.id}`,
  });
  if (!userLimit.allowed) {
    return createRateLimitErrorResponse(userLimit, locale);
  }

  const [chunkCountRow] = await db
    .select({ total: count() })
    .from(documentChunks)
    .where(eq(documentChunks.userId, user.id));

  if ((chunkCountRow?.total ?? 0) === 0) {
    return NextResponse.json(
      {
        error:
          locale === "zh"
            ? "知识库当前为空，请先上传或一键导入示例政策文档。"
            : "Your knowledge base is empty. Add or import a policy document first.",
      },
      { status: 400 },
    );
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

  let citations: RagCitation[];
  try {
    citations = await searchKnowledgeChunks({
      userId: user.id,
      query: latestQuestion,
      storeProfileId: selectedStore?.id ?? null,
      topK: 3,
    });
  } catch (error: unknown) {
    console.error("[api/rag] Vector search failed:", error);
    return NextResponse.json(
      {
        error:
          "Unable to search knowledge base vectors right now. No credits were charged.",
      },
      { status: 502 },
    );
  }

  const questionPreview =
    latestQuestion.length > 80
      ? `${latestQuestion.slice(0, 80)}...`
      : latestQuestion;

  const deduction = await deductUserCredits({
    userId: user.id,
    cost: RAG_QA_CREDIT_COST,
    description: `RAG Knowledge Q&A: ${questionPreview}`,
  });

  if (!deduction.ok) {
    return NextResponse.json(
      {
        error: "Insufficient credits. Please top up to query your knowledge base.",
        code: "INSUFFICIENT_CREDITS",
      },
      { status: 402 },
    );
  }

  try {
    const modelMessages = await convertToModelMessages(messages);
    const modelName = getAiModelName();
    const embeddingModelName = getEmbeddingModelName();

    const result = streamText({
      model: getAiChatModel(),
      temperature: 0.2,
      system: buildRagSystemPrompt(citations, selectedStore, locale),
      messages: modelMessages,
      onFinish: async ({ text }) => {
        const cleanedReply = text.trim();
        if (!cleanedReply) {
          await refundUserCredits({
            userId: user.id,
            amount: RAG_QA_CREDIT_COST,
            description: "Refund for empty RAG Q&A response",
          });
          revalidatePath("/dashboard");
          return;
        }

        const resultPayload: Record<string, unknown> = {
          reply: cleanedReply,
          citations,
          matchedCount: citations.length,
          model: modelName,
          embeddingModel: embeddingModelName,
          storeProfileId: selectedStore?.id ?? null,
          storeName: selectedStore?.name ?? null,
        };

        try {
          await db.insert(generations).values({
            userId: user.id,
            type: "rag_qa",
            sourceUrl: selectedStore?.storeUrl ?? null,
            prompt: latestQuestion.slice(0, 500),
            result: resultPayload,
            creditsUsed: RAG_QA_CREDIT_COST,
          });
          revalidatePath("/dashboard");
        } catch (dbError: unknown) {
          console.error("[api/rag] Failed to persist RAG generation:", dbError);
        }
      },
    });

    const responseMetadata: RagMessageMetadata = {
      citations,
      matchedCount: citations.length,
    };

    return result.toUIMessageStreamResponse({
      headers: buildRateLimitHeaders(userLimit),
      messageMetadata: ({ part }) => {
        if (part.type === "start") {
          return responseMetadata;
        }
        return undefined;
      },
      onError: (streamError) => {
        console.error("[api/rag] Stream error:", streamError);
        Sentry.captureException(streamError, {
          tags: { route: "/api/rag", stage: "stream" },
        });
        return "RAG response interrupted. Please try again.";
      },
    });
  } catch (error: unknown) {
    console.error("[api/rag] Failed to initialize RAG stream:", error);
    Sentry.captureException(error, {
      tags: { route: "/api/rag", stage: "init" },
    });
    await refundUserCredits({
      userId: user.id,
      amount: RAG_QA_CREDIT_COST,
      description: "Refund for failed RAG Q&A initialization",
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
