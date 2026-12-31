"use server";

import { revalidatePath } from "next/cache";
import * as Sentry from "@sentry/nextjs";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import {
  documentChunks,
  knowledgeDocuments,
  storeProfiles,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import type { Locale } from "@/lib/i18n/config";
import {
  chunkDocumentText,
  embedTexts,
  isEmbeddingConfigured,
} from "@/lib/rag";
import { checkRateLimit } from "@/lib/ratelimit";
import {
  createKnowledgeDocumentSchema,
  type CreateKnowledgeDocumentInput,
} from "@/lib/validations/knowledge";
import type { ActionResult } from "@/types/action";
import type { KnowledgeDocumentItem } from "@/types/dashboard";

const deleteKnowledgeDocumentSchema = z.object({
  id: z.uuid("Invalid document ID."),
});

interface SamplePolicyTemplate {
  title: string;
  category: "shipping" | "returns" | "product";
  content: string;
}

function getSamplePolicies(locale: Locale): SamplePolicyTemplate[] {
  if (locale === "zh") {
    return [
      {
        title: "全球物流配送与时效说明",
        category: "shipping",
        content: [
          "订单处理时效：所有现货订单将在付款确认后的 1-2 个工作日内完成打包与出库（周末及法定节假日顺延）。发货后系统会自动发送包含物流单号的邮件。",
          "运费标准：美国、加拿大与欧洲地区满 $75 享标准免邮；未满 $75 收取 $8.95 固定运费。支持加急快递（DHL / FedEx），固定收费 $19.95。",
          "预计送达时间：标准追踪物流通常在 5-8 个工作日送达；加急快递通常在 2-4 个工作日送达。海关抽检可能造成额外 1-3 个工作日延迟，关税由收件人按当地政策承担（DDP 订单除外）。",
        ].join("\n\n"),
      },
      {
        title: "30 天无忧退换货政策",
        category: "returns",
        content: [
          "退换货期限：自签收之日起 30 个自然日内，支持无理由申请退货或换货。商品需保持全新未使用状态、保留原始吊牌及完整原包装。",
          "不可退货情形：已拆封的个人护理/食品类商品、定制刻字商品以及标注“Final Sale（最终特卖）”的清仓商品，非质量问题不支持退货。",
          "退货运费与退款时效：如因商品破损、错发或质量缺陷退货，退货运费由店铺全额承担并提供免费预付面单；如因个人原因（尺码不合、不喜欢）退货，需从退款中扣除 $6.95 退货物流费。仓库签收并质检通过后，退款将在 3-5 个工作日内原路退回。",
        ].join("\n\n"),
      },
      {
        title: "陶瓷手冲器具与服饰保养指南",
        category: "product",
        content: [
          "陶瓷手冲滤杯：采用 1280°C 高温烧制，适配市面通用的 01/02 号 V60 锥形滤纸。支持洗碗机上层清洗，但不建议放入明火或电磁炉直接加热。",
          "有机棉基础款 T 恤：采用 260gsm 重磅精梳有机棉，预缩水处理，正常水洗缩水率低于 2%。建议 30°C 以下冷水翻面轻柔机洗，避免高温烘干与漂白剂，以延长版型与印花寿命。",
        ].join("\n\n"),
      },
    ];
  }

  return [
    {
      title: "Global Shipping & Delivery Policy",
      category: "shipping",
      content: [
        "Order Processing: All in-stock orders are packed and dispatched within 1-2 business days after payment confirmation (excluding weekends and public holidays). Tracking numbers are emailed automatically once shipped.",
        "Shipping Rates: Free tracked standard shipping on orders over $75 to the US, Canada, and EU. Orders under $75 have a flat $8.95 shipping fee. Express courier delivery (DHL / FedEx) is available for a flat $19.95.",
        "Estimated Delivery Times: Standard tracked shipping arrives in 5-8 business days. Express shipping arrives in 2-4 business days. Customs inspections may add 1-3 business days, and local import duties are the buyer's responsibility unless marked DDP.",
      ].join("\n\n"),
    },
    {
      title: "30-Day Hassle-Free Returns & Refunds",
      category: "returns",
      content: [
        "Return Window: Eligible items can be returned or exchanged within 30 calendar days of delivery. Products must be unused, unwashed, with original tags and packaging intact.",
        "Non-Returnable Items: Opened personal care items, custom engraved products, and items marked Final Sale cannot be returned unless they arrive damaged or defective.",
        "Return Shipping & Refund Timing: We provide a free prepaid return label for damaged, defective, or incorrect items. For preference or sizing returns, a $6.95 return shipping fee is deducted from the refund. Refunds are processed to the original payment method within 3-5 business days after warehouse inspection.",
      ].join("\n\n"),
    },
    {
      title: "Product Care & Sizing Guide",
      category: "product",
      content: [
        "Ceramic Pour-Over Dripper: Kiln-fired at 1280°C and compatible with standard size 01 and 02 V60 cone paper filters. Top-rack dishwasher safe; never place directly on open flame or induction stovetops.",
        "Heavyweight Organic Cotton Tee: Crafted from 260gsm pre-shrunk combed organic cotton with under 2% shrinkage. Machine wash cold inside out below 30°C, do not bleach, and lay flat or tumble dry low.",
      ].join("\n\n"),
    },
  ];
}

async function indexSingleDocument(params: {
  userId: string;
  title: string;
  category: "shipping" | "returns" | "product" | "faq";
  storeProfileId: string | null;
  storeName: string | null;
  content: string;
}): Promise<KnowledgeDocumentItem> {
  const chunks = chunkDocumentText(params.content);
  if (chunks.length === 0) {
    throw new Error("Document content could not be split into valid chunks.");
  }

  const embeddings = await embedTexts(chunks);

  const created = await db.transaction(async (tx) => {
    const [doc] = await tx
      .insert(knowledgeDocuments)
      .values({
        userId: params.userId,
        storeProfileId: params.storeProfileId,
        title: params.title,
        category: params.category,
        content: params.content,
        chunkCount: chunks.length,
      })
      .returning();

    if (!doc) {
      throw new Error("Failed to insert knowledge document.");
    }

    await tx.insert(documentChunks).values(
      chunks.map((chunkText, index) => ({
        documentId: doc.id,
        userId: params.userId,
        chunkIndex: index,
        content: chunkText,
        embedding: embeddings[index]!,
      })),
    );

    return doc;
  });

  return {
    id: created.id,
    title: created.title,
    category: created.category,
    storeProfileId: created.storeProfileId,
    storeName: params.storeName,
    chunkCount: created.chunkCount,
    contentPreview: created.content.slice(0, 160),
    createdAt: created.createdAt.toISOString(),
  };
}

export async function createKnowledgeDocumentAction(
  input: CreateKnowledgeDocumentInput,
): Promise<ActionResult<KnowledgeDocumentItem>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      error: "Please sign in to manage your knowledge base.",
    };
  }

  if (!isEmbeddingConfigured()) {
    return {
      success: false,
      error:
        "Embedding API is not configured. Add EMBEDDING_API_KEY to .env.local.",
    };
  }

  const rateLimit = await checkRateLimit({
    tier: "knowledge_write",
    identifier: `user:${user.id}`,
  });
  if (!rateLimit.allowed) {
    return {
      success: false,
      error: `Too many indexing requests. Please wait ${rateLimit.retryAfterSeconds}s and try again.`,
    };
  }

  const parsed = createKnowledgeDocumentSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error:
        parsed.error.issues[0]?.message ?? "Please check your document fields.",
    };
  }

  let verifiedStoreId: string | null = null;
  let verifiedStoreName: string | null = null;
  if (parsed.data.storeProfileId) {
    const [store] = await db
      .select({ id: storeProfiles.id, name: storeProfiles.name })
      .from(storeProfiles)
      .where(
        and(
          eq(storeProfiles.id, parsed.data.storeProfileId),
          eq(storeProfiles.userId, user.id),
        ),
      )
      .limit(1);

    if (store) {
      verifiedStoreId = store.id;
      verifiedStoreName = store.name;
    }
  }

  try {
    const item = await indexSingleDocument({
      userId: user.id,
      title: parsed.data.title,
      category: parsed.data.category,
      storeProfileId: verifiedStoreId,
      storeName: verifiedStoreName,
      content: parsed.data.content,
    });

    revalidatePath("/dashboard");
    return { success: true, data: item };
  } catch (error: unknown) {
    console.error("[actions/knowledge] Failed to index document:", error);
    Sentry.captureException(error, {
      tags: { action: "createKnowledgeDocumentAction" },
    });
    return {
      success: false,
      error:
        "Failed to generate embeddings and save document. Please try again.",
    };
  }
}

export async function seedSamplePoliciesAction(input: {
  locale: Locale;
  storeProfileId?: string | null;
}): Promise<ActionResult<KnowledgeDocumentItem[]>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      error: "Please sign in to import sample policies.",
    };
  }

  if (!isEmbeddingConfigured()) {
    return {
      success: false,
      error:
        "Embedding API is not configured. Add EMBEDDING_API_KEY to .env.local.",
    };
  }

  const rateLimit = await checkRateLimit({
    tier: "knowledge_write",
    identifier: `user:${user.id}`,
  });
  if (!rateLimit.allowed) {
    return {
      success: false,
      error: `Too many indexing requests. Please wait ${rateLimit.retryAfterSeconds}s and try again.`,
    };
  }

  let verifiedStoreId: string | null = null;
  let verifiedStoreName: string | null = null;
  if (input.storeProfileId) {
    const [store] = await db
      .select({ id: storeProfiles.id, name: storeProfiles.name })
      .from(storeProfiles)
      .where(
        and(
          eq(storeProfiles.id, input.storeProfileId),
          eq(storeProfiles.userId, user.id),
        ),
      )
      .limit(1);

    if (store) {
      verifiedStoreId = store.id;
      verifiedStoreName = store.name;
    }
  }

  const templates = getSamplePolicies(input.locale);

  try {
    const createdItems: KnowledgeDocumentItem[] = [];
    for (const template of templates) {
      const created = await indexSingleDocument({
        userId: user.id,
        title: template.title,
        category: template.category,
        storeProfileId: verifiedStoreId,
        storeName: verifiedStoreName,
        content: template.content,
      });
      createdItems.push(created);
    }

    revalidatePath("/dashboard");
    return { success: true, data: createdItems };
  } catch (error: unknown) {
    console.error("[actions/knowledge] Failed to seed sample policies:", error);
    return {
      success: false,
      error: "Failed to import sample policy documents. Please try again.",
    };
  }
}

export async function deleteKnowledgeDocumentAction(
  id: string,
): Promise<ActionResult<{ id: string }>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      success: false,
      error: "Please sign in to delete documents.",
    };
  }

  const parsed = deleteKnowledgeDocumentSchema.safeParse({ id });
  if (!parsed.success) {
    return { success: false, error: "Invalid document ID." };
  }

  try {
    const [deleted] = await db
      .delete(knowledgeDocuments)
      .where(
        and(
          eq(knowledgeDocuments.id, parsed.data.id),
          eq(knowledgeDocuments.userId, user.id),
        ),
      )
      .returning({ id: knowledgeDocuments.id });

    if (!deleted) {
      return {
        success: false,
        error: "Document not found or already deleted.",
      };
    }

    revalidatePath("/dashboard");
    return { success: true, data: { id: deleted.id } };
  } catch (error: unknown) {
    console.error("[actions/knowledge] Failed to delete document:", error);
    return {
      success: false,
      error: "Unable to delete document right now.",
    };
  }
}
