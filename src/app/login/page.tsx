import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Coins } from "lucide-react";

import { OAuthLoginButtons } from "@/app/login/_components/oauth-login-buttons";
import { BrandLogo } from "@/components/shared/brand-logo";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { enabledOAuthProviders } from "@/lib/auth.config";
import type { Dictionary } from "@/lib/i18n";
import { getServerI18n } from "@/lib/i18n/server";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in to ShopPulse AI to access your SEO diagnostics dashboard.",
};

interface LoginSearchParams {
  callbackUrl?: string | string[];
  error?: string | string[];
}

function getFirstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function resolveAuthErrorMessage(
  errorCode: string,
  errors: Dictionary["login"]["errors"],
): string {
  switch (errorCode) {
    case "OAuthAccountNotLinked":
      return errors.OAuthAccountNotLinked;
    case "AccessDenied":
      return errors.AccessDenied;
    case "Configuration":
      return errors.Configuration;
    default:
      return errors.Default;
  }
}

async function LoginCardContent({
  searchParams,
  t,
}: {
  searchParams: Promise<LoginSearchParams>;
  t: Dictionary;
}): Promise<ReactElement> {
  const resolvedParams = await searchParams;
  const callbackUrl = getFirstParam(resolvedParams.callbackUrl);
  const errorCode = getFirstParam(resolvedParams.error);
  const errorMessage = errorCode
    ? resolveAuthErrorMessage(errorCode, t.login.errors)
    : undefined;

  return (
    <CardContent className="flex flex-col gap-4">
      {errorMessage ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
        >
          {errorMessage}
        </div>
      ) : null}

      <OAuthLoginButtons
        githubEnabled={enabledOAuthProviders.github}
        googleEnabled={enabledOAuthProviders.google}
        callbackUrl={callbackUrl}
      />
    </CardContent>
  );
}

function LoginCardSkeleton(): ReactElement {
  return (
    <CardContent className="flex flex-col gap-3">
      <Skeleton className="h-9 w-full rounded-lg" />
      <Skeleton className="h-9 w-full rounded-lg" />
    </CardContent>
  );
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}): Promise<ReactElement> {
  const { t } = await getServerI18n();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b border-border/80 bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-6">
          <Button
            variant="ghost"
            size="sm"
            render={<Link href="/" />}
            nativeButton={false}
          >
            <ArrowLeft className="size-4" />
            <span>{t.common.backToHome}</span>
          </Button>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-12">
        <Card>
          <CardHeader className="gap-2">
            <BrandLogo markClassName="size-6" />
            <CardTitle className="text-xl">{t.login.title}</CardTitle>
            <CardDescription>{t.login.description}</CardDescription>
          </CardHeader>

          <Suspense fallback={<LoginCardSkeleton />}>
            <LoginCardContent searchParams={searchParams} t={t} />
          </Suspense>

          <CardFooter className="justify-between gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Coins className="size-3.5 text-primary" />
              <span>{t.login.starterCreditsNote}</span>
            </span>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}
