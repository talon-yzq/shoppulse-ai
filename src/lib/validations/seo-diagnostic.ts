import { z } from "zod";

export const SEO_DIAGNOSTIC_CREDIT_COST = 2;

export const seoIssueSeveritySchema = z.enum(["high", "medium", "low"]);

export const seoDiagnosticSchema = z.object({
  overallScore: z
    .number()
    .min(0)
    .max(100)
    .describe("Overall on-page SEO health score from 0 to 100."),
  summary: z
    .string()
    .describe("Concise 2-sentence executive SEO verdict for this product page."),
  pageTitle: z.object({
    current: z
      .string()
      .describe("The current page title found on the page, or 'Missing'."),
    recommended: z
      .string()
      .describe("An optimized 50-65 character high-CTR SEO product title."),
    reason: z
      .string()
      .describe("Why the recommended title improves rankings and click-through rate."),
  }),
  metaDescription: z.object({
    current: z
      .string()
      .describe("The current meta description found on the page, or 'Missing'."),
    recommended: z
      .string()
      .describe(
        "An optimized 140-160 character meta description with value proposition and CTA.",
      ),
    reason: z
      .string()
      .describe("Why this meta description outperforms the current one."),
  }),
  keywordOpportunities: z
    .array(z.string())
    .min(3)
    .max(8)
    .describe("3 to 8 high-intent primary and long-tail keyword opportunities."),
  issues: z
    .array(
      z.object({
        severity: seoIssueSeveritySchema,
        category: z
          .string()
          .describe(
            "Short category label such as Title, Metadata, Headings, Schema, Images, or Copy.",
          ),
        issue: z.string().describe("Specific SEO weakness detected on the page."),
        recommendation: z
          .string()
          .describe("Concrete, actionable fix the merchant can apply right away."),
      }),
    )
    .min(2)
    .max(6),
  conversionTips: z
    .array(z.string())
    .min(2)
    .max(4)
    .describe("2 to 4 actionable PDP conversion copywriting improvements."),
});

export type SeoIssueSeverity = z.infer<typeof seoIssueSeveritySchema>;
export type SeoDiagnosticResult = z.infer<typeof seoDiagnosticSchema>;

function normalizeUrlInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return "";
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export const seoDiagnoseRequestSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "Product URL is required.")
    .max(2048, "URL is too long.")
    .transform(normalizeUrlInput)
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
    }, "Enter a valid public product URL (e.g. https://store.com/products/item)."),
  storeProfileId: z.uuid().nullable().optional(),
  locale: z.enum(["en", "zh"]).optional(),
});

export type SeoDiagnoseRequestInput = z.input<typeof seoDiagnoseRequestSchema>;
