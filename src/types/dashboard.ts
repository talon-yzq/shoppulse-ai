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
  creditsUsed: number;
  createdAt: string;
  pending?: boolean;
}
