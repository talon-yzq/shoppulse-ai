"use client";

import type { FormEvent, ReactElement } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useObject } from "@ai-sdk/react";
import {
  Coins,
  Globe,
  Loader2,
  RotateCcw,
  ScanSearch,
  Sparkles,
  Square,
  Store,
} from "lucide-react";
import { toast } from "sonner";

import { SeoDiagnosticCards } from "@/app/dashboard/_components/seo-diagnostic-cards";
import { useI18n } from "@/components/shared/i18n-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  SEO_DIAGNOSTIC_CREDIT_COST,
  seoDiagnoseRequestSchema,
  seoDiagnosticSchema,
  type SeoDiagnoseRequestInput,
  type SeoDiagnosticResult,
} from "@/lib/validations/seo-diagnostic";
import type { StoreProfileItem } from "@/types/dashboard";

function parseObjectErrorMessage(error: Error, fallback: string): string {
  const raw = error.message?.trim();
  if (!raw) {
    return fallback;
  }

  try {
    const parsed = JSON.parse(raw) as { error?: unknown };
    if (typeof parsed.error === "string" && parsed.error.length > 0) {
      return parsed.error;
    }
  } catch {
    // Plain text error message
  }

  return raw;
}

interface SeoDiagnosticPanelProps {
  storeProfiles: StoreProfileItem[];
  credits: number;
}

export function SeoDiagnosticPanel({
  storeProfiles,
  credits,
}: SeoDiagnosticPanelProps): ReactElement {
  const router = useRouter();
  const { locale, t } = useI18n();
  const [urlInput, setUrlInput] = useState<string>("");
  const [submittedUrl, setSubmittedUrl] = useState<string | null>(null);
  const [selectedStoreId, setSelectedStoreId] = useState<string>(
    storeProfiles[0]?.id ?? "",
  );

  const selectedStore =
    storeProfiles.find((profile) => profile.id === selectedStoreId) ?? null;

  const { object, submit, isLoading, stop, clear } = useObject<
    typeof seoDiagnosticSchema,
    SeoDiagnosticResult,
    SeoDiagnoseRequestInput
  >({
    api: "/api/seo-diagnose",
    schema: seoDiagnosticSchema,
    onFinish: ({ object: finishedObject, error }) => {
      if (finishedObject) {
        toast.success(t.seo.toastCompleted);
      } else if (error) {
        toast.error(parseObjectErrorMessage(error, t.seo.genericError));
      }
      router.refresh();
    },
    onError: (error) => {
      toast.error(parseObjectErrorMessage(error, t.seo.genericError));
      router.refresh();
    },
  });

  const hasEnoughCredits = credits >= SEO_DIAGNOSTIC_CREDIT_COST;

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (isLoading) {
      return;
    }

    if (!hasEnoughCredits) {
      toast.error(t.seo.noCreditsWarning);
      return;
    }

    const parsed = seoDiagnoseRequestSchema.safeParse({
      url: urlInput,
      storeProfileId: selectedStoreId || null,
      locale,
    });

    if (!parsed.success) {
      toast.error(
        parsed.error.issues[0]?.message ?? t.seo.invalidUrlError,
      );
      return;
    }

    setSubmittedUrl(parsed.data.url);
    submit({
      url: parsed.data.url,
      storeProfileId: selectedStoreId || null,
      locale,
    });
  }

  function handleClear(): void {
    stop();
    clear();
    setSubmittedUrl(null);
  }

  return (
    <Card>
      <CardHeader className="border-b border-border/80">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <ScanSearch className="size-4" />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>{t.seo.title}</CardTitle>
              <Badge
                variant="outline"
                className="border-primary/25 bg-primary/10 text-primary"
              >
                <Coins className="size-3" />
                <span>{t.seo.costBadge}</span>
              </Badge>
            </div>
            <CardDescription>{t.seo.description}</CardDescription>
          </div>
        </div>

        <CardAction>
          <div className="flex flex-wrap items-center gap-2">
            {storeProfiles.length > 0 ? (
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground">
                <Store className="size-3.5 text-primary" />
                <span className="sr-only">{t.seo.storeContextLabel}</span>
                <select
                  value={selectedStoreId}
                  onChange={(event) => setSelectedStoreId(event.target.value)}
                  disabled={isLoading}
                  className="bg-transparent text-xs font-medium text-foreground outline-none"
                >
                  <option value="">{t.seo.noStoreContext}</option>
                  {storeProfiles.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            {object ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleClear}
                disabled={isLoading}
              >
                <RotateCcw className="size-3.5" />
                <span>{t.seo.clear}</span>
              </Button>
            ) : null}
          </div>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-4 pt-5">
        {!hasEnoughCredits ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {t.seo.noCreditsWarning}
          </p>
        ) : null}

        <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Globe className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                value={urlInput}
                onChange={(event) => setUrlInput(event.target.value)}
                placeholder={t.seo.urlPlaceholder}
                aria-label={t.seo.urlLabel}
                disabled={isLoading}
                className="pl-9"
              />
            </div>

            {isLoading ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => stop()}
                className="shrink-0"
              >
                <Square className="size-3.5 fill-current" />
                <span>{t.seo.stop}</span>
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={!urlInput.trim() || !hasEnoughCredits}
                className="shrink-0"
              >
                <Sparkles className="size-3.5" />
                <span>{t.seo.runAudit}</span>
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              {isLoading ? (
                <span className="inline-flex items-center gap-1.5 text-primary">
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>{t.seo.auditing}</span>
                </span>
              ) : selectedStore ? (
                <button
                  type="button"
                  onClick={() => setUrlInput(selectedStore.storeUrl)}
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  <span>{t.seo.useStoreUrl}:</span>
                  <span className="max-w-[260px] truncate font-medium">
                    {selectedStore.storeUrl}
                  </span>
                </button>
              ) : null}
            </div>

            <span className="inline-flex items-center gap-1.5">
              <Coins className="size-3.5 text-primary" />
              <span>
                {credits} {t.dashboard.creditsAvailable}
              </span>
            </span>
          </div>
        </form>

        {isLoading || object ? (
          <SeoDiagnosticCards
            data={object ?? {}}
            isLoading={isLoading}
            sourceUrl={submittedUrl}
          />
        ) : null}
      </CardContent>
    </Card>
  );
}
