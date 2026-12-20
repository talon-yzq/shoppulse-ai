"use client";

import type { FormEvent, ReactElement } from "react";
import { useCallback, useOptimistic, useState, useTransition } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  History,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  createGenerationDraftAction,
  deleteGenerationAction,
  getGenerationsAction,
  type GenerationHistoryFilter,
} from "@/actions/generations";
import { GenerationDetailDialog } from "@/app/dashboard/_components/generation-detail-dialog";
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
import { Skeleton } from "@/components/ui/skeleton";
import type { Locale } from "@/lib/i18n";
import { createGenerationNoteSchema } from "@/lib/validations/store-profile";
import type { GenerationItem } from "@/types/dashboard";

const PAGE_SIZE = 5;

const HISTORY_FILTERS: readonly GenerationHistoryFilter[] = [
  "all",
  "seo_diagnostic",
  "rag_qa",
  "chat",
];

type OptimisticGenerationAction =
  | { type: "add"; item: GenerationItem }
  | { type: "delete"; id: string };

function generationsReducer(
  state: GenerationItem[],
  action: OptimisticGenerationAction,
): GenerationItem[] {
  switch (action.type) {
    case "add":
      return [action.item, ...state].slice(0, PAGE_SIZE);
    case "delete":
      return state.filter((item) => item.id !== action.id);
  }
}

function formatUtcTimestamp(isoString: string, locale: Locale): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

interface GenerationHistoryPanelProps {
  initialGenerations: GenerationItem[];
  totalGenerations: number;
  credits: number;
}

export function GenerationHistoryPanel({
  initialGenerations,
  totalGenerations,
  credits,
}: GenerationHistoryPanelProps): ReactElement {
  const { locale, t } = useI18n();
  const [showDraftForm, setShowDraftForm] = useState<boolean>(false);
  const [sourceUrl, setSourceUrl] = useState<string>("");
  const [prompt, setPrompt] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const [activeFilter, setActiveFilter] =
    useState<GenerationHistoryFilter>("all");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [remoteItems, setRemoteItems] = useState<GenerationItem[] | null>(null);
  const [remoteTotal, setRemoteTotal] = useState<number | null>(null);

  const [, startMutationTransition] = useTransition();
  const [isLoadingPage, startPageTransition] = useTransition();

  const isDefaultFirstPage = activeFilter === "all" && currentPage === 1;
  const baseItems = isDefaultFirstPage
    ? initialGenerations.slice(0, PAGE_SIZE)
    : (remoteItems ?? []);
  const activeTotal = isDefaultFirstPage
    ? totalGenerations
    : (remoteTotal ?? 0);
  const totalPages = Math.max(1, Math.ceil(activeTotal / PAGE_SIZE));

  const [optimisticGenerations, applyOptimistic] = useOptimistic<
    GenerationItem[],
    OptimisticGenerationAction
  >(baseItems, generationsReducer);

  const selectedItem =
    selectedItemId !== null
      ? (optimisticGenerations.find((entry) => entry.id === selectedItemId) ??
        null)
      : null;

  const fetchPage = useCallback(
    (filter: GenerationHistoryFilter, page: number) => {
      setActiveFilter(filter);
      setCurrentPage(page);

      if (filter === "all" && page === 1) {
        setRemoteItems(null);
        setRemoteTotal(null);
        return;
      }

      startPageTransition(async () => {
        const result = await getGenerationsAction({
          filter,
          page,
          pageSize: PAGE_SIZE,
        });

        if (!result.success) {
          toast.error(result.error);
          return;
        }

        setRemoteItems(result.data.items);
        setRemoteTotal(result.data.total);
      });
    },
    [],
  );

  function getFilterLabel(filter: GenerationHistoryFilter): string {
    if (filter === "all") {
      return t.generations.filterAll;
    }
    return t.generations.types[filter];
  }

  function handleSaveDraft(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    const parsed = createGenerationNoteSchema.safeParse({
      sourceUrl,
      prompt,
    });
    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? t.generations.validationFallback,
      );
      return;
    }

    setFormError(null);
    const submittedUrl = parsed.data.sourceUrl;
    const submittedPrompt = parsed.data.prompt;
    setSourceUrl("");
    setPrompt("");
    setShowDraftForm(false);

    // Jump back to page 1 of All so the newly created draft appears immediately.
    if (!isDefaultFirstPage) {
      setActiveFilter("all");
      setCurrentPage(1);
      setRemoteItems(null);
      setRemoteTotal(null);
    }

    const tempId = `optimistic-gen-${crypto.randomUUID()}`;
    startMutationTransition(async () => {
      applyOptimistic({
        type: "add",
        item: {
          id: tempId,
          type: "seo_diagnostic",
          sourceUrl: submittedUrl,
          prompt: submittedPrompt,
          result: {
            status: "queued",
            summary: "Saved diagnostic request ready for AI analysis.",
          },
          creditsUsed: 0,
          createdAt: new Date().toISOString(),
          pending: true,
        },
      });

      const result = await createGenerationDraftAction({
        sourceUrl: submittedUrl ?? "",
        prompt: submittedPrompt,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(t.generations.toastSaved);
    });
  }

  function handleDelete(item: GenerationItem): void {
    if (selectedItemId === item.id) {
      setSelectedItemId(null);
    }

    startMutationTransition(async () => {
      applyOptimistic({ type: "delete", id: item.id });

      const result = await deleteGenerationAction(item.id);

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(t.generations.toastDeleted);

      if (!isDefaultFirstPage) {
        const nextTotal = Math.max(0, activeTotal - 1);
        const nextMaxPage = Math.max(1, Math.ceil(nextTotal / PAGE_SIZE));
        const targetPage = Math.min(currentPage, nextMaxPage);
        fetchPage(activeFilter, targetPage);
      }
    });
  }

  return (
    <>
      <Card>
        <CardHeader className="border-b border-border/70">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <History className="size-4" />
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>{t.generations.title}</CardTitle>
                <Badge variant="secondary">
                  {activeTotal} {t.generations.totalRecordsLabel}
                </Badge>
              </div>
              <CardDescription>{t.generations.description}</CardDescription>
            </div>
          </div>
          <CardAction>
            <Button
              size="sm"
              variant={showDraftForm ? "outline" : "secondary"}
              onClick={() => {
                setShowDraftForm((prev) => !prev);
                setFormError(null);
              }}
            >
              <Plus className="size-4" />
              <span>
                {showDraftForm ? t.common.close : t.generations.saveDraft}
              </span>
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent className="flex flex-col gap-4 pt-4">
          {showDraftForm ? (
            <form
              onSubmit={handleSaveDraft}
              className="flex flex-col gap-3 rounded-lg border border-border bg-muted/30 p-3.5"
            >
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Input
                  name="sourceUrl"
                  placeholder={t.generations.urlPlaceholder}
                  value={sourceUrl}
                  onChange={(event) => setSourceUrl(event.target.value)}
                />
                <Input
                  name="prompt"
                  placeholder={t.generations.promptPlaceholder}
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                  required
                />
              </div>

              {formError ? (
                <p role="alert" className="text-xs text-destructive">
                  {formError}
                </p>
              ) : null}

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  {t.generations.draftCostHint}
                </span>
                <Button type="submit" size="sm">
                  <Sparkles className="size-3.5" />
                  <span>{t.generations.saveToHistory}</span>
                </Button>
              </div>
            </form>
          ) : null}

          {totalGenerations > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {HISTORY_FILTERS.map((filter) => (
                  <Button
                    key={filter}
                    type="button"
                    size="xs"
                    variant={activeFilter === filter ? "default" : "outline"}
                    disabled={isLoadingPage}
                    onClick={() => fetchPage(filter, 1)}
                  >
                    {getFilterLabel(filter)}
                  </Button>
                ))}
              </div>
              {totalPages > 1 ? (
                <span className="text-xs text-muted-foreground">
                  {currentPage} / {totalPages}
                </span>
              ) : null}
            </div>
          ) : null}

          {isLoadingPage ? (
            <div className="flex flex-col gap-2.5">
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-lg" />
            </div>
          ) : optimisticGenerations.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/30 px-6 py-10 text-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <History className="size-5" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-foreground">
                  {t.generations.emptyTitle}
                </p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  {t.generations.emptyDescription}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-border/70 rounded-lg border border-border">
              {optimisticGenerations.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 p-3.5 transition-colors hover:bg-muted/30 data-[pending=true]:opacity-70 sm:flex-row sm:items-center"
                  data-pending={item.pending ? "true" : "false"}
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">
                        {t.generations.types[item.type]}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {item.creditsUsed}{" "}
                        {item.creditsUsed === 1
                          ? t.common.creditSingular
                          : t.common.creditPlural}
                      </span>
                      <span className="text-xs text-muted-foreground">·</span>
                      <span className="text-xs text-muted-foreground">
                        {formatUtcTimestamp(item.createdAt, locale)} UTC
                      </span>
                      {item.pending ? (
                        <Badge variant="outline">
                          <Loader2 className="size-3 animate-spin" />
                          {t.common.saving}
                        </Badge>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(item.pending)}
                      onClick={() => setSelectedItemId(item.id)}
                      className="truncate text-left text-sm font-medium text-foreground hover:text-primary hover:underline disabled:pointer-events-none"
                    >
                      {item.prompt}
                    </button>

                    {item.sourceUrl ? (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-fit max-w-full items-center gap-1 truncate text-xs text-muted-foreground hover:text-foreground hover:underline"
                      >
                        <span className="truncate">{item.sourceUrl}</span>
                        <ExternalLink className="size-3 shrink-0" />
                      </a>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-1 self-end sm:self-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled={Boolean(item.pending)}
                      onClick={() => setSelectedItemId(item.id)}
                    >
                      <Eye className="size-3.5" />
                      <span>{t.generations.viewDetails}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t.generations.deleteRecordAria}
                      disabled={Boolean(item.pending)}
                      onClick={() => handleDelete(item)}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 ? (
            <div className="flex items-center justify-between gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage <= 1 || isLoadingPage}
                onClick={() => fetchPage(activeFilter, currentPage - 1)}
              >
                <ChevronLeft className="size-4" />
                <span>{t.generations.prevPage}</span>
              </Button>

              <span className="text-xs text-muted-foreground">
                {currentPage} / {totalPages}
              </span>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages || isLoadingPage}
                onClick={() => fetchPage(activeFilter, currentPage + 1)}
              >
                <span>{t.generations.nextPage}</span>
                <ChevronRight className="size-4" />
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <GenerationDetailDialog
        item={selectedItem}
        credits={credits}
        onClose={() => setSelectedItemId(null)}
      />
    </>
  );
}
