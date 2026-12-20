import type { AdapterAccountType } from "next-auth/adapters";
import { relations } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  vector,
} from "drizzle-orm/pg-core";

export const generationTypeEnum = pgEnum("generation_type", [
  "seo_diagnostic",
  "rag_qa",
  "chat",
]);

export const storeBrandToneEnum = pgEnum("store_brand_tone", [
  "professional",
  "friendly",
  "luxury",
  "playful",
]);

export const creditTransactionTypeEnum = pgEnum("credit_transaction_type", [
  "stripe_topup",
  "ai_usage",
  "signup_bonus",
  "refund",
]);

export const knowledgeDocumentCategoryEnum = pgEnum(
  "knowledge_document_category",
  ["shipping", "returns", "product", "faq"],
);

export const users = pgTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("email_verified", {
    mode: "date",
    withTimezone: true,
  }),
  image: text("image"),
  credits: integer("credits").notNull().default(20),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const accounts = pgTable(
  "accounts",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => [
    primaryKey({
      columns: [account.provider, account.providerAccountId],
    }),
    index("accounts_user_id_idx").on(account.userId),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    sessionToken: text("session_token").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expires: timestamp("expires", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
  },
  (session) => [index("sessions_user_id_idx").on(session.userId)],
);

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
  },
  (verificationToken) => [
    primaryKey({
      columns: [verificationToken.identifier, verificationToken.token],
    }),
  ],
);

export const storeProfiles = pgTable(
  "store_profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    storeUrl: text("store_url").notNull(),
    brandTone: storeBrandToneEnum("brand_tone")
      .notNull()
      .default("professional"),
    targetAudience: text("target_audience"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("store_profiles_user_id_idx").on(table.userId),
    index("store_profiles_user_updated_at_idx").on(
      table.userId,
      table.updatedAt,
    ),
  ],
);

export const generations = pgTable(
  "generations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: generationTypeEnum("type").notNull().default("seo_diagnostic"),
    sourceUrl: text("source_url"),
    prompt: text("prompt").notNull(),
    result: jsonb("result").$type<Record<string, unknown>>(),
    creditsUsed: integer("credits_used").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("generations_user_id_idx").on(table.userId),
    index("generations_user_created_at_idx").on(table.userId, table.createdAt),
  ],
);

export const creditTransactions = pgTable(
  "credit_transactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: creditTransactionTypeEnum("type").notNull(),
    delta: integer("delta").notNull(),
    balanceAfter: integer("balance_after").notNull(),
    amountCents: integer("amount_cents"),
    currency: text("currency"),
    packId: text("pack_id"),
    stripeEventId: text("stripe_event_id").unique(),
    stripeSessionId: text("stripe_session_id").unique(),
    description: text("description").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("credit_transactions_user_id_idx").on(table.userId),
    index("credit_transactions_user_created_at_idx").on(
      table.userId,
      table.createdAt,
    ),
  ],
);

export const knowledgeDocuments = pgTable(
  "knowledge_documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    storeProfileId: uuid("store_profile_id").references(() => storeProfiles.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    category: knowledgeDocumentCategoryEnum("category")
      .notNull()
      .default("faq"),
    content: text("content").notNull(),
    chunkCount: integer("chunk_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("knowledge_documents_user_id_idx").on(table.userId),
    index("knowledge_documents_user_created_at_idx").on(
      table.userId,
      table.createdAt,
    ),
    index("knowledge_documents_store_profile_idx").on(table.storeProfileId),
  ],
);

export const documentChunks = pgTable(
  "document_chunks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => knowledgeDocuments.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    chunkIndex: integer("chunk_index").notNull(),
    content: text("content").notNull(),
    embedding: vector("embedding", { dimensions: 1024 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("document_chunks_document_id_idx").on(table.documentId),
    index("document_chunks_user_id_idx").on(table.userId),
    index("document_chunks_embedding_idx").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops"),
    ),
  ],
);

export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
  sessions: many(sessions),
  storeProfiles: many(storeProfiles),
  generations: many(generations),
  creditTransactions: many(creditTransactions),
  knowledgeDocuments: many(knowledgeDocuments),
  documentChunks: many(documentChunks),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const storeProfilesRelations = relations(storeProfiles, ({ one }) => ({
  user: one(users, {
    fields: [storeProfiles.userId],
    references: [users.id],
  }),
}));

export const generationsRelations = relations(generations, ({ one }) => ({
  user: one(users, {
    fields: [generations.userId],
    references: [users.id],
  }),
}));

export const creditTransactionsRelations = relations(
  creditTransactions,
  ({ one }) => ({
    user: one(users, {
      fields: [creditTransactions.userId],
      references: [users.id],
    }),
  }),
);

export const knowledgeDocumentsRelations = relations(
  knowledgeDocuments,
  ({ one, many }) => ({
    user: one(users, {
      fields: [knowledgeDocuments.userId],
      references: [users.id],
    }),
    storeProfile: one(storeProfiles, {
      fields: [knowledgeDocuments.storeProfileId],
      references: [storeProfiles.id],
    }),
    chunks: many(documentChunks),
  }),
);

export const documentChunksRelations = relations(
  documentChunks,
  ({ one }) => ({
    document: one(knowledgeDocuments, {
      fields: [documentChunks.documentId],
      references: [knowledgeDocuments.id],
    }),
    user: one(users, {
      fields: [documentChunks.userId],
      references: [users.id],
    }),
  }),
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;

export type StoreProfile = typeof storeProfiles.$inferSelect;
export type NewStoreProfile = typeof storeProfiles.$inferInsert;
export type StoreBrandTone = (typeof storeBrandToneEnum.enumValues)[number];

export type Generation = typeof generations.$inferSelect;
export type NewGeneration = typeof generations.$inferInsert;
export type GenerationType = (typeof generationTypeEnum.enumValues)[number];

export type CreditTransaction = typeof creditTransactions.$inferSelect;
export type NewCreditTransaction = typeof creditTransactions.$inferInsert;
export type CreditTransactionType =
  (typeof creditTransactionTypeEnum.enumValues)[number];

export type KnowledgeDocument = typeof knowledgeDocuments.$inferSelect;
export type NewKnowledgeDocument = typeof knowledgeDocuments.$inferInsert;
export type KnowledgeDocumentCategory =
  (typeof knowledgeDocumentCategoryEnum.enumValues)[number];

export type DocumentChunk = typeof documentChunks.$inferSelect;
export type NewDocumentChunk = typeof documentChunks.$inferInsert;
