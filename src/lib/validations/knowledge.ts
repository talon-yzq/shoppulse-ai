import { z } from "zod";

export const RAG_QA_CREDIT_COST = 1;
export const MAX_KNOWLEDGE_DOC_CHARS = 30_000;

export const KNOWLEDGE_CATEGORY_OPTIONS = [
  "shipping",
  "returns",
  "product",
  "faq",
] as const;

export const knowledgeCategorySchema = z.enum(KNOWLEDGE_CATEGORY_OPTIONS);

export type KnowledgeCategoryOption = z.infer<typeof knowledgeCategorySchema>;

export const createKnowledgeDocumentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Document title must be at least 2 characters.")
    .max(120, "Document title must be under 120 characters."),
  category: knowledgeCategorySchema,
  storeProfileId: z.uuid().nullable().optional(),
  content: z
    .string()
    .trim()
    .min(20, "Document content must be at least 20 characters.")
    .max(
      MAX_KNOWLEDGE_DOC_CHARS,
      `Document content must be under ${MAX_KNOWLEDGE_DOC_CHARS.toLocaleString()} characters.`,
    ),
});

export type CreateKnowledgeDocumentInput = z.infer<
  typeof createKnowledgeDocumentSchema
>;

export const ragCitationSchema = z.object({
  index: z.number().int().positive(),
  chunkId: z.string(),
  documentId: z.string(),
  documentTitle: z.string(),
  category: knowledgeCategorySchema,
  content: z.string(),
  similarity: z.number().min(0).max(1),
});

export type RagCitation = z.infer<typeof ragCitationSchema>;

export interface RagMessageMetadata {
  citations?: RagCitation[];
  matchedCount?: number;
}
