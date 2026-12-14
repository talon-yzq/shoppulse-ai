import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { Activity, Coins, Sparkles, Store } from "lucide-react";

import { GenerationHistoryPanel } from "@/app/dashboard/_components/generation-history-panel";
import { SignOutButton } from "@/app/dashboard/_components/sign-out-button";
import { StoreProfilesPanel } from "@/app/dashboard/_components/store-profiles-panel";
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
import { generations, storeProfiles } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import type { GenerationItem, StoreProfileItem } from "@/types/dashboard";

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
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const [profileRows, generationRows] = await Promise.all([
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
      .limit(20),
  ]);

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
    creditsUsed: row.creditsUsed,
    createdAt: row.createdAt.toISOString(),
  }));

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
              Welcome back, {user.name ?? "Merchant"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {user.email ?? "OAuth account connected"}
            </p>
          </div>
        </div>

        <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-border bg-muted/60 px-3.5 py-2 text-sm">
          <Coins className="size-4 text-primary" />
          <span className="font-semibold text-foreground">{user.credits}</span>
          <span className="text-muted-foreground">credits available</span>
        </div>
      </section>

      <section
        aria-label="Workspace metrics"
        className="grid gap-4 sm:grid-cols-3"
      >
        <Card>
          <CardHeader>
            <div className="mb-1 flex size-8 items-center justify-center rounded-lg bg-muted text-foreground">
              <Coins className="size-4" />
            </div>
            <CardDescription>Credit Balance</CardDescription>
            <CardTitle className="text-2xl font-semibold">
              {user.credits}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            New accounts start with 20 free credits for SEO audits and RAG chat.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="mb-1 flex size-8 items-center justify-center rounded-lg bg-muted text-foreground">
              <Store className="size-4" />
            </div>
            <CardDescription>Store Profiles</CardDescription>
            <CardTitle className="text-2xl font-semibold">
              {initialProfiles.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Connected Shopify storefronts and brand tones saved for AI context.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="mb-1 flex size-8 items-center justify-center rounded-lg bg-muted text-foreground">
              <Activity className="size-4" />
            </div>
            <CardDescription>Generation History</CardDescription>
            <CardTitle className="text-2xl font-semibold">
              {initialGenerations.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Recent diagnostic drafts and AI runs persisted in Supabase
            PostgreSQL.
          </CardContent>
        </Card>
      </section>

      <section aria-label="Workspace management" className="flex flex-col gap-6">
        <StoreProfilesPanel initialProfiles={initialProfiles} />
        <GenerationHistoryPanel initialGenerations={initialGenerations} />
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

export default function DashboardPage(): ReactElement {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border/80 bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-6">
          <Link
            href="/"
            className="flex items-center gap-2 font-semibold tracking-tight"
          >
            <Sparkles className="size-5 text-primary" />
            <span>ShopPulse AI</span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-10">
        <Suspense fallback={<DashboardSkeleton />}>
          <DashboardOverview />
        </Suspense>
      </main>
    </div>
  );
}
