import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { count, eq } from "drizzle-orm";
import {
  Activity,
  BookOpenText,
  Coins,
  SearchCheck,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { SignOutButton } from "@/app/dashboard/_components/sign-out-button";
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
import { generations } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Manage your ShopPulse AI credits, diagnostics, and knowledge base.",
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

  const [generationStats] = await db
    .select({ total: count() })
    .from(generations)
    .where(eq(generations.userId, user.id));

  const generationCount = generationStats?.total ?? 0;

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
              <Activity className="size-4" />
            </div>
            <CardDescription>Total Generations</CardDescription>
            <CardTitle className="text-2xl font-semibold">
              {generationCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            All diagnostics and AI outputs are persisted in Supabase PostgreSQL.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="mb-1 flex size-8 items-center justify-center rounded-lg bg-muted text-foreground">
              <ShieldCheck className="size-4" />
            </div>
            <CardDescription>Route Protection</CardDescription>
            <CardTitle className="text-2xl font-semibold">Active</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Protected by Next.js 16 proxy and server-side session verification.
          </CardContent>
        </Card>
      </section>

      <section
        aria-label="Workspace modules"
        className="grid gap-4 sm:grid-cols-2"
      >
        <Card>
          <CardHeader>
            <div className="mb-1 flex size-8 items-center justify-center rounded-lg bg-muted text-foreground">
              <SearchCheck className="size-4" />
            </div>
            <CardTitle>Shopify SEO Diagnostics</CardTitle>
            <CardDescription>
              Analyze product pages for titles, metadata, and conversion copy.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Your workspace is authenticated and connected to Drizzle ORM. Store
            profile CRUD and history tracking arrive in Day 4.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="mb-1 flex size-8 items-center justify-center rounded-lg bg-muted text-foreground">
              <BookOpenText className="size-4" />
            </div>
            <CardTitle>RAG Knowledge Base</CardTitle>
            <CardDescription>
              Index store policies and answer customer questions with citations.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Credit accounting is ready on your profile for upcoming Stripe top-ups
            and vector-powered AI workflows.
          </CardContent>
        </Card>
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

      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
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
