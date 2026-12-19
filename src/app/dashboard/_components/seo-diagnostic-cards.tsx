"use client";

import type { ReactElement } from "react";
import type { DeepPartial } from "ai";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Lightbulb,
  Search,
  Sparkles,
  Tag,
} from "lucide-react";
import { toast } from "sonner";

import { useI18n } from "@/components/shared/i18n-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type {
  SeoDiagnosticResult,
  SeoIssueSeverity,
} from "@/lib/validations/seo-diagnostic";

export interface ScrapedSignalsSummary {
  imageCount?: number;
  imagesMissingAlt?: number;
  hasProductSchema?: boolean;
  scrapeMethod?: string;
}

interface SeoDiagnosticCardsProps {
  data: DeepPartial<SeoDiagnosticResult> | SeoDiagnosticResult;
  isLoading?: boolean;
  sourceUrl?: string | null;
  scraped?: ScrapedSignalsSummary | null;
}

export function formatDiagnosticAsMarkdown(
  diagnostic: SeoDiagnosticResult,
  sourceUrl?: string | null,
): string {
  const lines: string[] = [
    `# SEO Diagnostic Report (${diagnostic.overallScore}/100)`,
  ];

  if (sourceUrl) {
    lines.push(`URL: ${sourceUrl}`);
  }

  lines.push(
    "",
    `## Summary`,
    diagnostic.summary,
    "",
    `## Page Title`,
    `- Current: ${diagnostic.pageTitle.current}`,
    `- Recommended: ${diagnostic.pageTitle.recommended}`,
    `- Why: ${diagnostic.pageTitle.reason}`,
    "",
    `## Meta Description`,
    `- Current: ${diagnostic.metaDescription.current}`,
    `- Recommended: ${diagnostic.metaDescription.recommended}`,
    `- Why: ${diagnostic.metaDescription.reason}`,
    "",
    `## Keyword Opportunities`,
    diagnostic.keywordOpportunities.map((kw) => `- ${kw}`).join("\n"),
    "",
    `## Prioritized SEO Issues`,
    diagnostic.issues
      .map(
        (issue) =>
          `- [${issue.severity.toUpperCase()}] (${issue.category}) ${issue.issue}\n  Fix: ${issue.recommendation}`,
      )
      .join("\n"),
    "",
    `## Conversion Copy Tips`,
    diagnostic.conversionTips.map((tip) => `- ${tip}`).join("\n"),
  );

  return lines.join("\n");
}

function getSeverityBadgeClass(severity: SeoIssueSeverity): string {
  if (severity === "high") {
    return "border-destructive/30 bg-destructive/10 text-destructive";
  }
  if (severity === "medium") {
    return "border-primary/30 bg-primary/10 text-primary";
  }
  return "border-border bg-muted text-muted-foreground";
}

function isSeverity(value: unknown): value is SeoIssueSeverity {
  return value === "high" || value === "medium" || value === "low";
}

interface CopyComparisonCardProps {
  heading: string;
  current?: string;
  recommended?: string;
  reason?: string;
  isLoading?: boolean;
}

function CopyComparisonCard({
  heading,
  current,
  recommended,
  reason,
  isLoading,
}: CopyComparisonCardProps): ReactElement {
  const { t } = useI18n();

  async function handleCopy(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t.seo.copiedToast);
    } catch {
      toast.error(t.seo.genericError);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="size-4 shrink-0 text-primary" />
          <h4 className="text-sm font-semibold text-foreground">{heading}</h4>
        </div>
        {recommended ? (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => void handleCopy(recommended)}
          >
            <Copy className="size-3" />
            <span>{t.seo.copyBtn}</span>
          </Button>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          {t.seo.currentLabel}
        </span>
        {current !== undefined ? (
          <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs leading-5 break-words text-muted-foreground">
            {current}
          </p>
        ) : isLoading ? (
          <Skeleton className="h-10 w-full rounded-lg" />
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium tracking-wide text-primary uppercase">
            {t.seo.recommendedLabel}
          </span>
          {recommended ? (
            <span className="text-[11px] text-muted-foreground">
              {recommended.length} chars
            </span>
          ) : null}
        </div>
        {recommended !== undefined ? (
          <p className="rounded-lg border border-primary/25 bg-primary/5 px-3 py-2 text-xs leading-5 font-medium break-words text-foreground">
            {recommended}
          </p>
        ) : isLoading ? (
          <Skeleton className="h-12 w-full rounded-lg" />
        ) : null}
      </div>

      {reason !== undefined ? (
        <p className="text-xs leading-5 break-words text-muted-foreground">
          <span className="font-medium text-foreground">
            {t.seo.reasonLabel}:{" "}
          </span>
          {reason}
        </p>
      ) : isLoading ? (
        <Skeleton className="h-4 w-4/5" />
      ) : null}
    </div>
  );
}

export function SeoDiagnosticCards({
  data,
  isLoading = false,
  sourceUrl,
  scraped,
}: SeoDiagnosticCardsProps): ReactElement {
  const { t } = useI18n();

  const score =
    typeof data.overallScore === "number"
      ? Math.max(0, Math.min(100, Math.round(data.overallScore)))
      : null;

  const scoreTier =
    score === null
      ? null
      : score >= 80
        ? {
            label: t.seo.scoreExcellent,
            badgeClass: "border-primary/25 bg-primary/10 text-primary",
            barClass: "bg-primary",
          }
        : score >= 50
          ? {
              label: t.seo.scoreFair,
              badgeClass: "border-border bg-secondary text-secondary-foreground",
              barClass: "bg-primary/75",
            }
          : {
              label: t.seo.scorePoor,
              badgeClass:
                "border-destructive/30 bg-destructive/10 text-destructive",
              barClass: "bg-destructive",
            };

  const keywords = (data.keywordOpportunities ?? []).filter(
    (item): item is string =>
      typeof item === "string" && item.trim().length > 0,
  );

  const issues = (data.issues ?? []).filter(
    (item): item is NonNullable<typeof item> => Boolean(item),
  );

  const conversionTips = (data.conversionTips ?? []).filter(
    (item): item is string =>
      typeof item === "string" && item.trim().length > 0,
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 shrink-0 text-primary" />
              <span className="text-xs font-medium text-muted-foreground">
                {t.seo.scoreLabel}
              </span>
            </div>
            {score !== null && scoreTier ? (
              <div className="flex items-baseline gap-2.5">
                <span className="text-3xl font-bold tracking-tight text-foreground">
                  {score}
                </span>
                <span className="text-sm text-muted-foreground">/ 100</span>
                <Badge
                  variant="outline"
                  className={cn("text-xs font-medium", scoreTier.badgeClass)}
                >
                  {scoreTier.label}
                </Badge>
              </div>
            ) : (
              <Skeleton className="h-9 w-36" />
            )}
          </div>

          {scraped ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                variant="outline"
                className={
                  scraped.hasProductSchema
                    ? "border-primary/25 bg-primary/10 text-primary"
                    : "text-muted-foreground"
                }
              >
                {scraped.hasProductSchema
                  ? t.seo.schemaFound
                  : t.seo.schemaMissing}
              </Badge>
              {typeof scraped.imageCount === "number" &&
              scraped.imageCount > 0 ? (
                <Badge variant="outline">
                  {scraped.imagesMissingAlt ?? 0}/{scraped.imageCount}{" "}
                  {t.seo.imagesAltSummary}
                </Badge>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-500",
              scoreTier ? scoreTier.barClass : "bg-primary/40",
            )}
            style={{ width: `${score ?? 15}%` }}
          />
        </div>

        {data.summary ? (
          <p className="text-sm leading-6 break-words text-foreground">
            {data.summary}
          </p>
        ) : isLoading ? (
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        ) : null}

        {sourceUrl ? (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex max-w-full items-center gap-1 text-xs text-primary hover:underline"
          >
            <Search className="size-3 shrink-0" />
            <span className="truncate">{sourceUrl}</span>
            <ExternalLink className="size-3 shrink-0" />
          </a>
        ) : null}
      </div>

      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <CopyComparisonCard
          heading={t.seo.pageTitleHeading}
          current={data.pageTitle?.current}
          recommended={data.pageTitle?.recommended}
          reason={data.pageTitle?.reason}
          isLoading={isLoading}
        />
        <CopyComparisonCard
          heading={t.seo.metaDescriptionHeading}
          current={data.metaDescription?.current}
          recommended={data.metaDescription?.recommended}
          reason={data.metaDescription?.reason}
          isLoading={isLoading}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <Tag className="size-4 shrink-0 text-primary" />
          <h4 className="text-sm font-semibold text-foreground">
            {t.seo.keywordsHeading}
          </h4>
        </div>
        {keywords.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {keywords.map((keyword, index) => (
              <Badge
                key={`${keyword}-${index}`}
                variant="secondary"
                className="px-2.5 py-1 text-xs font-medium"
              >
                {keyword}
              </Badge>
            ))}
          </div>
        ) : isLoading ? (
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-32 rounded-full" />
            <Skeleton className="h-6 w-28 rounded-full" />
          </div>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-4 shrink-0 text-primary" />
          <h4 className="text-sm font-semibold text-foreground">
            {t.seo.issuesHeading}
          </h4>
        </div>
        {issues.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            {issues.map((item, index) => {
              const severity: SeoIssueSeverity = isSeverity(item.severity)
                ? item.severity
                : "medium";
              return (
                <div
                  key={`${item.category ?? "issue"}-${index}`}
                  className="flex min-w-0 flex-col gap-1.5 rounded-lg border border-border bg-background p-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[11px] font-medium",
                        getSeverityBadgeClass(severity),
                      )}
                    >
                      {t.seo.severity[severity]}
                    </Badge>
                    {item.category ? (
                      <Badge variant="secondary" className="text-[11px]">
                        {item.category}
                      </Badge>
                    ) : null}
                  </div>
                  {item.issue ? (
                    <p className="text-sm font-medium break-words text-foreground">
                      {item.issue}
                    </p>
                  ) : null}
                  {item.recommendation ? (
                    <p className="text-xs leading-5 break-words text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {t.seo.recommendationLabel}:{" "}
                      </span>
                      {item.recommendation}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : isLoading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-16 w-full rounded-lg" />
            <Skeleton className="h-16 w-full rounded-lg" />
          </div>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <Lightbulb className="size-4 shrink-0 text-primary" />
          <h4 className="text-sm font-semibold text-foreground">
            {t.seo.conversionTipsHeading}
          </h4>
        </div>
        {conversionTips.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {conversionTips.map((tip, index) => (
              <li
                key={`${index}-${tip.slice(0, 16)}`}
                className="flex items-start gap-2.5 text-sm leading-6 break-words text-foreground"
              >
                <CheckCircle2 className="mt-1 size-4 shrink-0 text-primary" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        ) : isLoading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-5 w-full" />
            <Skeleton className="h-5 w-5/6" />
          </div>
        ) : null}
      </div>
    </div>
  );
}
