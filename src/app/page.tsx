import type { ReactElement } from "react";
import { Suspense } from "react";
import Link from "next/link";
import { BookOpenText, Coins, SearchCheck, Sparkles } from "lucide-react";

import { HeaderAuth } from "@/components/shared/header-auth";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface FeatureItem {
  title: string;
  description: string;
  detail: string;
  icon: typeof SearchCheck;
}

const FEATURES: FeatureItem[] = [
  {
    title: "Shopify SEO Diagnostics",
    description: "Structured audits for product titles, metadata, and copy.",
    detail:
      "Paste any Shopify product URL to stream actionable SEO scorecards, keyword gaps, and conversion-ready rewrites.",
    icon: SearchCheck,
  },
  {
    title: "RAG Support Knowledge Base",
    description: "Vector-powered answers grounded in your store policies.",
    detail:
      "Index shipping, refund, and product docs with pgvector so customer questions receive accurate, cited responses.",
    icon: BookOpenText,
  },
  {
    title: "Transparent Credit Billing",
    description: "Pay-as-you-grow credits backed by Stripe webhooks.",
    detail:
      "Start with 20 free credits on sign-in and top up anytime with transactional, idempotent credit accounting.",
    icon: Coins,
  },
];

export default function HomePage(): ReactElement {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border/80 bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-2 font-semibold tracking-tight">
            <Sparkles className="size-5 text-primary" />
            <span>ShopPulse AI</span>
          </div>
          <div className="flex items-center gap-2">
            <Suspense fallback={<Skeleton className="h-7 w-24 rounded-lg" />}>
              <HeaderAuth />
            </Suspense>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-12 px-6 py-16">
        <section className="flex max-w-2xl flex-col gap-5">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            <Sparkles className="size-3.5" />
            <span>AI-Powered E-Commerce SaaS</span>
          </div>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Turn Shopify product pages into high-converting search assets.
          </h1>
          <p className="text-base leading-7 text-muted-foreground sm:text-lg">
            ShopPulse AI combines structured product SEO diagnostics with a
            retrieval-augmented customer support knowledge base, built for
            modern e-commerce teams.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              size="lg"
              render={<Link href="/dashboard" />}
              nativeButton={false}
            >
              Open Dashboard
            </Button>
            <Button
              size="lg"
              variant="outline"
              render={<a href="#features" />}
              nativeButton={false}
            >
              Explore Capabilities
            </Button>
          </div>
        </section>

        <section
          id="features"
          aria-label="Core capabilities"
          className="grid gap-4 sm:grid-cols-3"
        >
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card key={feature.title}>
                <CardHeader>
                  <div className="mb-2 flex size-9 items-center justify-center rounded-lg bg-muted text-foreground">
                    <Icon className="size-4" />
                  </div>
                  <CardTitle>{feature.title}</CardTitle>
                  <CardDescription>{feature.description}</CardDescription>
                </CardHeader>
                <CardContent className="text-muted-foreground">
                  {feature.detail}
                </CardContent>
              </Card>
            );
          })}
        </section>
      </main>

      <footer className="border-t border-border/80 py-6">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 text-xs text-muted-foreground">
          <span>ShopPulse AI</span>
          <span>Next.js 16 · Tailwind CSS v4 · shadcn/ui</span>
        </div>
      </footer>
    </div>
  );
}
