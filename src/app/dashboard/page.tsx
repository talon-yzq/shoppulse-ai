import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { count, desc, eq } from "drizzle-orm";
import { Activity, Coins, Store } from "lucide-react";

import { AiChatPanel } from "@/app/dashboard/_components/ai-chat-panel";
import { BillingStatusToast } from "@/app/dashboard/_components/billing-status-toast";
import { BuyCreditsDialog } from "@/app/dashboard/_components/buy-credits-dialog";
import { CreditLedgerPanel } from "@/app/dashboard/_components/credit-ledger-panel";
import { GenerationHistoryPanel } from "@/app/dashboard/_components/generation-history-panel";
import { KnowledgeBasePanel } from "@/app/dashboard/_components/knowledge-base-panel";
import { SeoDiagnosticPanel } from "@/app/dashboard/_components/seo-diagnostic-panel";
import { SignOutButton } from "@/app/dashboard/_components/sign-out-button";
import { StoreProfilesPanel } from "@/app/dashboard/_components/store-profiles-panel";
import { BrandLogo } from "@/components/shared/brand-logo";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { db } from "@/db";
import {
  creditTransactions,
  generations,
  knowledgeDocuments,
  storeProfiles,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getServerI18n } from "@/lib/i18n/server";
import type {
  CreditTransactionItem,
  GenerationItem,
  KnowledgeDocumentItem,
  StoreProfileItem,
} from "@/types/dashboard";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "Manage your ShopPulse AI credits, store profiles, and generation history.",
};

function getInitials(name: string | null, email: string | null): string {
  const source = (name ?? email ?? "U").trim();
  return source.slice(0, 2).toUpperCase();
}

async function DashboardOverview(): Promise<ReactElement> {
  const [user, { t }] = await Promise.all([getCurrentUser(), getServerI18n()]);

  if (!user) {
    redirect("/login");
  }

  const [
    profileRows,
    generationRows,
    generationCountRows,
    transactionRows,
    transactionCountRows,
    documentRows,
  ] = await Promise.all([
    db
      .select()
      .from(storeProfiles)
      .where(eq(storeProfiles.userId, user.id))
      .orderBy(desc(storeProfiles.updatedAt)),
    db
      .select()
      .from(generations)
      .where(eq(generations.userId, user.id))
      .orderBy(desc(generations.createdAt))
      .limit(5),
    db
      .select({ total: count() })
      .from(generations)
      .where(eq(generations.userId, user.id)),
    db
      .select()
      .from(creditTransactions)
      .where(eq(creditTransactions.userId, user.id))
      .orderBy(desc(creditTransactions.createdAt))
      .limit(5),
    db
      .select({ total: count() })
      .from(creditTransactions)
      .where(eq(creditTransactions.userId, user.id)),
    db
      .select({
        id: knowledgeDocuments.id,
        title: knowledgeDocuments.title,
        category: knowledgeDocuments.category,
        storeProfileId: knowledgeDocuments.storeProfileId,
        storeName: storeProfiles.name,
        chunkCount: knowledgeDocuments.chunkCount,
        content: knowledgeDocuments.content,
        createdAt: knowledgeDocuments.createdAt,
      })
      .from(knowledgeDocuments)
      .leftJoin(
        storeProfiles,
        eq(knowledgeDocuments.storeProfileId, storeProfiles.id),
      )
      .where(eq(knowledgeDocuments.userId, user.id))
      .orderBy(desc(knowledgeDocuments.createdAt))
      .limit(24),
  ]);

  const totalGenerations = generationCountRows[0]?.total ?? 0;
  const totalTransactions = transactionCountRows[0]?.total ?? 0;

  const initialDocuments: KnowledgeDocumentItem[] = documentRows.map((row) => ({
    id: row.id,
    title: row.title,
    category: row.category,
    storeProfileId: row.storeProfileId,
    storeName: row.storeName,
    chunkCount: row.chunkCount,
    contentPreview: row.content.slice(0, 160),
    createdAt: row.createdAt.toISOString(),
  }));

  const initialProfiles: StoreProfileItem[] = profileRows.map((row) => ({
    id: row.id,
    name: row.name,
    storeUrl: row.storeUrl,
    brandTone: row.brandTone,
    targetAudience: row.targetAudience,
    updatedAt: row.updatedAt.toISOString(),
  }));

  const initialGenerations: GenerationItem[] = generationRows.map((row) => ({
    id: row.id,
    type: row.type,
    sourceUrl: row.sourceUrl,
    prompt: row.prompt,
    result: row.result,
    creditsUsed: row.creditsUsed,
    createdAt: row.createdAt.toISOString(),
  }));

  const initialTransactions: CreditTransactionItem[] = transactionRows.map(
    (row) => ({
      id: row.id,
      type: row.type,
      delta: row.delta,
      balanceAfter: row.balanceAfter,
      amountCents: row.amountCents,
      currency: row.currency,
      packId: row.packId,
      description: row.description,
      createdAt: row.createdAt.toISOString(),
    }),
  );

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          {user.image ? (
            <Image
              src={user.image}
              alt={user.name ?? "User avatar"}
              width={48}
              height={48}
              unoptimized
              referrerPolicy="no-referrer"
              className="size-12 rounded-full border border-border object-cover"
            />
          ) : (
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-sm font-semibold text-foreground">
              {getInitials(user.name, user.email)}
            </div>
          )}
          <div className="flex flex-col gap-0.5">
            <h1 className="text-xl font-semibold tracking-tight">
              {t.dashboard.welcomeBack},{" "}
              {user.name ?? t.dashboard.defaultMerchantName}
            </h1>
            <p className="text-sm text-muted-foreground">
              {user.email ?? t.dashboard.oauthConnectedFallback}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-primary/25 bg-primary/10 px-3.5 py-1.5 text-sm">
            <Coins className="size-4 text-primary" />
            <span className="font-semibold text-foreground">
              {user.credits}
            </span>
            <span className="text-muted-foreground">
              {t.dashboard.creditsAvailable}
            </span>
          </div>
          <BuyCreditsDialog />
        </div>
      </section>

      <section
        aria-label={t.dashboard.metricsAria}
        className="grid gap-4 sm:grid-cols-3"
      >
        <Card>
          <CardHeader>
            <div className="mb-1 flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Coins className="size-4" />
            </div>
            <CardDescription>{t.dashboard.metrics.creditBalance}</CardDescription>
            <CardTitle className="text-2xl font-semibold">
              {user.credits}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {t.dashboard.metrics.creditBalanceHint}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="mb-1 flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Store className="size-4" />
            </div>
            <CardDescription>{t.dashboard.metrics.storeProfiles}</CardDescription>
            <CardTitle className="text-2xl font-semibold">
              {initialProfiles.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {t.dashboard.metrics.storeProfilesHint}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="mb-1 flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Activity className="size-4" />
            </div>
            <CardDescription>
              {t.dashboard.metrics.generationHistory}
            </CardDescription>
            <CardTitle className="text-2xl font-semibold">
              {totalGenerations}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {t.dashboard.metrics.generationHistoryHint}
          </CardContent>
        </Card>
      </section>

      <section
        aria-label={t.dashboard.managementAria}
        className="flex flex-col gap-6"
      >
        <SeoDiagnosticPanel
          storeProfiles={initialProfiles}
          credits={user.credits}
        />
        <KnowledgeBasePanel
          initialDocuments={initialDocuments}
          storeProfiles={initialProfiles}
          credits={user.credits}
        />
        <AiChatPanel storeProfiles={initialProfiles} credits={user.credits} />
        <StoreProfilesPanel initialProfiles={initialProfiles} />
        <GenerationHistoryPanel
          initialGenerations={initialGenerations}
          totalGenerations={totalGenerations}
          credits={user.credits}
        />
        <CreditLedgerPanel
          initialTransactions={initialTransactions}
          totalTransactions={totalTransactions}
        />
      </section>
    </div>
  );
}

function DashboardSkeleton(): ReactElement {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-center justify-between rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="size-12 rounded-full" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-36" />
          </div>
        </div>
        <Skeleton className="h-9 w-36 rounded-lg" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
      </div>

      <Skeleton className="h-64 rounded-xl" />
      <Skeleton className="h-56 rounded-xl" />
    </div>
  );
}

export default async function DashboardPage(): Promise<ReactElement> {
  const { t } = await getServerI18n();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border/80 bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-6">
          <Link href="/" aria-label={t.common.brandHomeAria}>
            <BrandLogo />
          </Link>

          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-10">
        <Suspense fallback={null}>
          <BillingStatusToast />
        </Suspense>
        <Suspense fallback={<DashboardSkeleton />}>
          <DashboardOverview />
        </Suspense>
      </main>
    </div>
  );
}
