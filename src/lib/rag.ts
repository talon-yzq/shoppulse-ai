import "server-only";

import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { embed, embedMany } from "ai";
import { and, cosineDistance, eq, isNull, or, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  documentChunks,
  knowledgeDocuments,
  type StoreProfile,
} from "@/db/schema";
import { env } from "@/lib/env";
import type { Locale } from "@/lib/i18n/config";
import type { RagCitation } from "@/lib/validations/knowledge";

export const EMBEDDING_DIMENSIONS = 1024;
const DEFAULT_EMBEDDING_BASE_URL = "https://api.siliconflow.cn/v1";
const DEFAULT_EMBEDDING_MODEL = "BAAI/bge-m3";
const EMBEDDING_BATCH_SIZE = 16;
const MAX_CHUNKS_PER_DOCUMENT = 120;
const DEFAULT_CHUNK_SIZE = 500;
const DEFAULT_CHUNK_OVERLAP = 80;
const DEFAULT_TOP_K = 3;
const DEFAULT_MIN_SIMILARITY = 0.35;

export function isEmbeddingConfigured(): boolean {
  return Boolean(env.EMBEDDING_API_KEY);
}

export function getEmbeddingModelName(): string {
  return env.EMBEDDING_MODEL ?? DEFAULT_EMBEDDING_MODEL;
}

function getEmbeddingModel() {
  const apiKey = env.EMBEDDING_API_KEY;
  if (!apiKey) {
    throw new Error(
      "EMBEDDING_API_KEY is not configured. Add it to .env.local to enable RAG embeddings.",
    );
  }

  const provider = createOpenAICompatible({
    name: "shoppulse-embeddings",
    apiKey,
    baseURL: env.EMBEDDING_BASE_URL ?? DEFAULT_EMBEDDING_BASE_URL,
  });

  return provider.embeddingModel(getEmbeddingModelName());
}

function splitLongUnit(text: string, maxLen: number, overlap: number): string[] {
  const pieces: string[] = [];
  const step = Math.max(1, maxLen - overlap);
  let start = 0;

  while (start < text.length) {
    const end = Math.min(text.length, start + maxLen);
    const slice = text.slice(start, end).trim();
    if (slice.length > 0) {
      pieces.push(slice);
    }
    if (end >= text.length) {
      break;
    }
    start += step;
  }

  return pieces;
}

function splitParagraphIntoSentences(paragraph: string): string[] {
  const parts = paragraph
    .split(/(?<=[。！？.!?\n])\s+/)
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0);

  return parts.length > 0 ? parts : [paragraph];
}

export function chunkDocumentText(
  rawText: string,
  options?: { chunkSize?: number; overlap?: number },
): string[] {
  const chunkSize = options?.chunkSize ?? DEFAULT_CHUNK_SIZE;
  const overlap = Math.min(
    options?.overlap ?? DEFAULT_CHUNK_OVERLAP,
    Math.floor(chunkSize / 3),
  );

  const normalized = rawText
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!normalized) {
    return [];
  }

  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((para) => para.trim())
    .filter((para) => para.length > 0);

  const units: string[] = [];
  for (const paragraph of paragraphs) {
    if (paragraph.length <= chunkSize) {
      units.push(paragraph);
      continue;
    }

    const sentences = splitParagraphIntoSentences(paragraph);
    for (const sentence of sentences) {
      if (sentence.length <= chunkSize) {
        units.push(sentence);
      } else {
        units.push(...splitLongUnit(sentence, chunkSize, overlap));
      }
    }
  }

  const chunks: string[] = [];
  let buffer = "";

  for (const unit of units) {
    const separator = buffer.length > 0 ? "\n\n" : "";
    if (buffer.length + separator.length + unit.length <= chunkSize) {
      buffer = `${buffer}${separator}${unit}`;
      continue;
    }

    if (buffer.trim().length > 0) {
      chunks.push(buffer.trim());
    }

    const tail =
      overlap > 0 && buffer.length > overlap
        ? buffer.slice(buffer.length - overlap).trim()
        : "";
    buffer = tail ? `${tail}\n${unit}` : unit;

    if (buffer.length > chunkSize) {
      const splitOverflow = splitLongUnit(buffer, chunkSize, overlap);
      chunks.push(...splitOverflow.slice(0, -1));
      buffer = splitOverflow[splitOverflow.length - 1] ?? "";
    }
  }

  if (buffer.trim().length > 0) {
    chunks.push(buffer.trim());
  }

  return chunks.slice(0, MAX_CHUNKS_PER_DOCUMENT);
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) {
    return [];
  }

  const model = getEmbeddingModel();
  const vectors: number[][] = [];

  for (let offset = 0; offset < texts.length; offset += EMBEDDING_BATCH_SIZE) {
    const batch = texts.slice(offset, offset + EMBEDDING_BATCH_SIZE);
    const { embeddings } = await embedMany({
      model,
      values: batch,
    });

    for (const vector of embeddings) {
      if (vector.length !== EMBEDDING_DIMENSIONS) {
        throw new Error(
          `Expected ${EMBEDDING_DIMENSIONS}-dim embedding vector, received ${vector.length}.`,
        );
      }
      vectors.push(vector);
    }
  }

  return vectors;
}

export async function embedQuery(query: string): Promise<number[]> {
  const { embedding } = await embed({
    model: getEmbeddingModel(),
    value: query.trim(),
  });

  if (embedding.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(
      `Expected ${EMBEDDING_DIMENSIONS}-dim query embedding, received ${embedding.length}.`,
    );
  }

  return embedding;
}

export interface SearchKnowledgeChunksParams {
  userId: string;
  query: string;
  storeProfileId?: string | null;
  topK?: number;
  minSimilarity?: number;
}

export async function searchKnowledgeChunks({
  userId,
  query,
  storeProfileId,
  topK = DEFAULT_TOP_K,
  minSimilarity = DEFAULT_MIN_SIMILARITY,
}: SearchKnowledgeChunksParams): Promise<RagCitation[]> {
  const queryEmbedding = await embedQuery(query);
  const distanceExpr = cosineDistance(documentChunks.embedding, queryEmbedding);
  const similarityExpr = sql<number>`1 - (${distanceExpr})`;

  const storeFilter = storeProfileId
    ? or(
        eq(knowledgeDocuments.storeProfileId, storeProfileId),
        isNull(knowledgeDocuments.storeProfileId),
      )
    : undefined;

  const whereClause = storeFilter
    ? and(
        eq(documentChunks.userId, userId),
        eq(knowledgeDocuments.userId, userId),
        storeFilter,
      )
    : and(
        eq(documentChunks.userId, userId),
        eq(knowledgeDocuments.userId, userId),
      );

  // ORDER BY cosine distance ascending so PostgreSQL pgvector uses the HNSW index.
  const rows = await db
    .select({
      chunkId: documentChunks.id,
      documentId: documentChunks.documentId,
      documentTitle: knowledgeDocuments.title,
      category: knowledgeDocuments.category,
      content: documentChunks.content,
      similarity: similarityExpr,
    })
    .from(documentChunks)
    .innerJoin(
      knowledgeDocuments,
      eq(documentChunks.documentId, knowledgeDocuments.id),
    )
    .where(whereClause)
    .orderBy(distanceExpr)
    .limit(topK);

  return rows
    .filter((row) => Number(row.similarity) >= minSimilarity)
    .map((row, idx) => ({
      index: idx + 1,
      chunkId: row.chunkId,
      documentId: row.documentId,
      documentTitle: row.documentTitle,
      category: row.category,
      content: row.content,
      similarity: Math.max(0, Math.min(1, Number(row.similarity))),
    }));
}

export function buildRagSystemPrompt(
  citations: RagCitation[],
  storeProfile: StoreProfile | null,
  locale: Locale,
): string {
  const languageDirective =
    locale === "zh"
      ? "Respond in clear, polite, merchant-ready Simplified Chinese unless the user explicitly writes in another language."
      : "Respond in clear, polite, merchant-ready English unless the user explicitly writes in another language.";

  const baseRules = [
    "You are ShopPulse AI Customer Support Copilot, a strict Retrieval-Augmented Generation (RAG) assistant for an e-commerce store.",
    "STRICT GROUNDING RULES:",
    "1. Answer ONLY using facts explicitly stated in the Knowledge Base Excerpts below.",
    "2. Cite supporting excerpts inline using square brackets like [1], [2], or [3].",
    "3. NEVER invent shipping timelines, fees, return windows, warranty terms, or payment methods that are not present in the excerpts.",
    "4. If the excerpts do not contain enough information to answer the question, clearly state that the store's knowledge base does not cover this detail and recommend escalating to human support.",
    languageDirective,
  ];

  if (storeProfile) {
    baseRules.push(
      "",
      "Active Store Context:",
      `- Store Name: ${storeProfile.name}`,
      `- Store URL: ${storeProfile.storeUrl}`,
      `- Brand Tone: ${storeProfile.brandTone}`,
      `- Target Audience: ${storeProfile.targetAudience ?? "Not specified"}`,
    );
  }

  if (citations.length === 0) {
    baseRules.push(
      "",
      "Knowledge Base Excerpts: NONE MATCHED.",
      "Because no relevant policy excerpt was found above the similarity threshold, politely inform the user that this topic is not covered in the uploaded store policies and advise contacting support or adding a policy document.",
    );
    return baseRules.join("\n");
  }

  const formattedExcerpts = citations.map(
    (citation) =>
      `[${citation.index}] Title: ${citation.documentTitle} (Category: ${citation.category}, Similarity: ${Math.round(citation.similarity * 100)}%)\n${citation.content}`,
  );

  return [
    ...baseRules,
    "",
    "Knowledge Base Excerpts:",
    formattedExcerpts.join("\n\n---\n\n"),
  ].join("\n");
}
