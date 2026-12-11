import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Coins, Sparkles } from "lucide-react";

import { OAuthLoginButtons } from "@/app/login/_components/oauth-login-buttons";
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

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to ShopPulse AI to access your SEO diagnostics dashboard.",
};

interface LoginSearchParams {
  callbackUrl?: string | string[];
  error?: string | string[];
}

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  OAuthAccountNotLinked:
    "This email is already linked to another sign-in provider. Please use your original provider.",
  AccessDenied: "Access was denied by the OAuth provider. Please try again.",
  Configuration:
    "Authentication provider configuration is incomplete. Check your environment variables.",
  Default: "Unable to complete sign-in. Please try again.",
};

function getFirstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function LoginCardContent({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}): Promise<ReactElement> {
  const resolvedParams = await searchParams;
  const callbackUrl = getFirstParam(resolvedParams.callbackUrl);
  const errorCode = getFirstParam(resolvedParams.error);
  const errorMessage = errorCode
    ? (AUTH_ERROR_MESSAGES[errorCode] ?? AUTH_ERROR_MESSAGES.Default)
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

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<LoginSearchParams>;
}): ReactElement {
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
            <span>Back to Home</span>
          </Button>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-12">
        <Card>
          <CardHeader className="gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Sparkles className="size-4 text-primary" />
              <span>ShopPulse AI</span>
            </div>
            <CardTitle className="text-xl">Sign in to your workspace</CardTitle>
            <CardDescription>
              Connect your account to run Shopify SEO diagnostics and manage
              your store knowledge base.
            </CardDescription>
          </CardHeader>

          <Suspense fallback={<LoginCardSkeleton />}>
            <LoginCardContent searchParams={searchParams} />
          </Suspense>

          <CardFooter className="justify-between gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Coins className="size-3.5 text-foreground" />
              <span>20 free credits granted automatically on first sign-in</span>
            </span>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}
