import { z } from "zod";

export const STORE_BRAND_TONES = [
  "professional",
  "friendly",
  "luxury",
  "playful",
] as const;

export type BrandToneOption = (typeof STORE_BRAND_TONES)[number];

export const STORE_BRAND_TONE_LABELS: Record<BrandToneOption, string> = {
  professional: "Professional",
  friendly: "Friendly",
  luxury: "Luxury",
  playful: "Playful",
};

export const storeBrandToneSchema = z.enum(STORE_BRAND_TONES);

function normalizeStoreUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return "";
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export const storeProfileInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Store name must be at least 2 characters.")
    .max(80, "Store name must be 80 characters or fewer."),
  storeUrl: z
    .string()
    .trim()
    .min(1, "Store URL is required.")
    .transform(normalizeStoreUrl)
    .refine((value) => {
      try {
        const parsed = new URL(value);
        return (
          (parsed.protocol === "https:" || parsed.protocol === "http:") &&
          parsed.hostname.includes(".")
        );
      } catch {
        return false;
      }
    }, "Enter a valid store URL (e.g. https://your-store.myshopify.com)."),
  brandTone: storeBrandToneSchema.default("professional"),
  targetAudience: z
    .string()
    .trim()
    .max(300, "Target audience must be 300 characters or fewer.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
});

export const updateStoreProfileInputSchema = storeProfileInputSchema.extend({
  id: z.uuid("Invalid store profile ID."),
});

export const storeProfileIdSchema = z.uuid("Invalid store profile ID.");

export const generationIdSchema = z.uuid("Invalid generation ID.");

export const createGenerationNoteSchema = z.object({
  sourceUrl: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && value.length > 0 ? normalizeStoreUrl(value) : null))
    .refine((value) => {
      if (!value) {
        return true;
      }
      try {
        const parsed = new URL(value);
        return (
          (parsed.protocol === "https:" || parsed.protocol === "http:") &&
          parsed.hostname.includes(".")
        );
      } catch {
        return false;
      }
    }, "Enter a valid product URL."),
  prompt: z
    .string()
    .trim()
    .min(4, "Prompt must be at least 4 characters.")
    .max(300, "Prompt must be 300 characters or fewer."),
});

export type StoreProfileFormInput = z.input<typeof storeProfileInputSchema>;
export type StoreProfileParsedInput = z.output<typeof storeProfileInputSchema>;
export type CreateGenerationNoteInput = z.input<typeof createGenerationNoteSchema>;
