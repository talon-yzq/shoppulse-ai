import type { KnowledgeCategoryOption } from "@/lib/validations/knowledge";
import type { BrandToneOption } from "@/lib/validations/store-profile";

export interface StoreProfileItem {
  id: string;
  name: string;
  storeUrl: string;
  brandTone: BrandToneOption;
  targetAudience: string | null;
  updatedAt: string;
  pending?: boolean;
}

export type GenerationItemType = "seo_diagnostic" | "rag_qa" | "chat";

export interface GenerationItem {
  id: string;
  type: GenerationItemType;
  sourceUrl: string | null;
  prompt: string;
  result: Record<string, unknown> | null;
  creditsUsed: number;
  createdAt: string;
  pending?: boolean;
}

export type CreditTransactionItemType =
  | "stripe_topup"
  | "ai_usage"
  | "signup_bonus"
  | "refund";

export interface CreditTransactionItem {
  id: string;
  type: CreditTransactionItemType;
  delta: number;
  balanceAfter: number;
  amountCents: number | null;
  currency: string | null;
  packId: string | null;
  description: string;
  createdAt: string;
}

export interface KnowledgeDocumentItem {
  id: string;
  title: string;
  category: KnowledgeCategoryOption;
  storeProfileId: string | null;
  storeName: string | null;
  chunkCount: number;
  contentPreview: string;
  createdAt: string;
  pending?: boolean;
}
