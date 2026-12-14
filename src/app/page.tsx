import type { ReactElement } from "react";
import { Suspense } from "react";
import Link from "next/link";
import { BookOpenText, Coins, SearchCheck, Sparkles } from "lucide-react";

import { BrandLogo } from "@/components/shared/brand-logo";
import { HeaderAuth } from "@/components/shared/header-auth";
import { LanguageToggle } from "@/components/shared/language-toggle";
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
import { getServerI18n } from "@/lib/i18n/server";

interface FeatureItem {
  title: string;
  description: string;
  detail: string;
  icon: typeof SearchCheck;
}

export default async function HomePage(): Promise<ReactElement> {
  const { t } = await getServerI18n();

  const features: FeatureItem[] = [
    {
      title: t.home.features.seoTitle,
      description: t.home.features.seoDescription,
      detail: t.home.features.seoDetail,
      icon: SearchCheck,
    },
    {
      title: t.home.features.ragTitle,
      description: t.home.features.ragDescription,
      detail: t.home.features.ragDetail,
      icon: BookOpenText,
    },
    {
      title: t.home.features.billingTitle,
      description: t.home.features.billingDescription,
      detail: t.home.features.billingDetail,
      icon: Coins,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border/80 bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-6">
          <Link href="/" aria-label={t.common.brandHomeAria}>
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-2">
            <Suspense fallback={<Skeleton className="h-7 w-24 rounded-lg" />}>
              <HeaderAuth />
            </Suspense>
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-12 px-6 py-16">
        <section className="flex max-w-2xl flex-col gap-5">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <Sparkles className="size-3.5" />
            <span>{t.home.badge}</span>
          </div>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            {t.home.heroTitle}
          </h1>
          <p className="text-base leading-7 text-muted-foreground sm:text-lg">
            {t.home.heroDescription}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              size="lg"
              render={<Link href="/dashboard" />}
              nativeButton={false}
            >
              {t.home.openDashboard}
            </Button>
            <Button
              size="lg"
              variant="outline"
              render={<a href="#features" />}
              nativeButton={false}
            >
              {t.home.exploreCapabilities}
            </Button>
          </div>
        </section>

        <section
          id="features"
          aria-label={t.home.featuresAria}
          className="grid gap-4 sm:grid-cols-3"
        >
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card key={feature.title}>
                <CardHeader>
                  <div className="mb-2 flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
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
          <span>{t.home.footerStack}</span>
        </div>
      </footer>
    </div>
  );
}
