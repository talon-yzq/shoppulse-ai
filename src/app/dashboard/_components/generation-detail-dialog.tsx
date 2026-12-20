"use client";

import type { FormEvent, KeyboardEvent, ReactElement } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  Bot,
  Coins,
  Copy,
  ExternalLink,
  Loader2,
  Send,
  Square,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";

import { RagCitationsList } from "@/app/dashboard/_components/rag-citations-list";
import {
  formatDiagnosticAsMarkdown,
  SeoDiagnosticCards,
  type ScrapedSignalsSummary,
} from "@/app/dashboard/_components/seo-diagnostic-cards";
import { useI18n } from "@/components/shared/i18n-provider";
import { MarkdownContent } from "@/components/shared/markdown-content";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import type { Locale } from "@/lib/i18n";
import {
  ragCitationSchema,
  type RagCitation,
} from "@/lib/validations/knowledge";
import {
  seoDiagnosticSchema,
  type SeoDiagnosticResult,
} from "@/lib/validations/seo-diagnostic";
import type { GenerationItem } from "@/types/dashboard";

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

function getStringField(
  record: Record<string, unknown> | null,
  key: string,
): string | null {
  if (!record) {
    return null;
  }
  const value = record[key];
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function getMessageText(message: UIMessage): string {
  return message.parts
    .filter(
      (part): part is { type: "text"; text: string } =>
        part.type === "text" && typeof part.text === "string",
    )
    .map((part) => part.text)
    .join("");
}

function parseChatErrorMessage(error: Error, fallback: string): string {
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
    // Plain text error
  }
  return raw;
}

function buildSeedMessages(item: GenerationItem): UIMessage[] {
  const record = item.result;

  if (record && Array.isArray(record.messages)) {
    const seeded: UIMessage[] = [];
    for (let idx = 0; idx < record.messages.length; idx += 1) {
      const entry = record.messages[idx];
      if (!entry || typeof entry !== "object") {
        continue;
      }
      const candidate = entry as { role?: unknown; text?: unknown };
      if (
        (candidate.role === "user" || candidate.role === "assistant") &&
        typeof candidate.text === "string" &&
        candidate.text.trim().length > 0
      ) {
        seeded.push({
          id: `${item.id}-seed-${idx}`,
          role: candidate.role,
          parts: [{ type: "text", text: candidate.text }],
        });
      }
    }
    if (seeded.length > 0) {
      return seeded;
    }
  }

  const seeded: UIMessage[] = [
    {
      id: `${item.id}-seed-prompt`,
      role: "user",
      parts: [{ type: "text", text: item.prompt }],
    },
  ];

  const reply = getStringField(record, "reply");
  const summary = getStringField(record, "summary");
  const assistantText = reply ?? summary;

  if (assistantText) {
    seeded.push({
      id: `${item.id}-seed-reply`,
      role: "assistant",
      parts: [{ type: "text", text: assistantText }],
    });
  }

  return seeded;
}

interface GenerationDetailThreadProps {
  item: GenerationItem;
  credits: number;
  onClose: () => void;
}

function GenerationDetailThread({
  item,
  credits,
  onClose,
}: GenerationDetailThreadProps): ReactElement {
  const router = useRouter();
  const { locale, t } = useI18n();
  const [followUpInput, setFollowUpInput] = useState<string>("");
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const shouldAutoScrollRef = useRef<boolean>(true);

  const initialMessages = useMemo(() => buildSeedMessages(item), [item]);
  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/chat" }),
    [],
  );

  const savedStoreProfileId = getStringField(item.result, "storeProfileId");
  const savedStoreName = getStringField(item.result, "storeName");
  const savedModel = getStringField(item.result, "model");

  const { messages, sendMessage, stop, status, clearError } = useChat({
    id: item.id,
    messages: initialMessages,
    transport,
    onFinish: () => {
      router.refresh();
    },
    onError: (error) => {
      toast.error(parseChatErrorMessage(error, t.chat.genericError));
      router.refresh();
    },
  });

  const isStreaming = status === "submitted" || status === "streaming";
  const hasCredits = credits > 0;

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || !shouldAutoScrollRef.current) {
      return;
    }
    container.scrollTop = container.scrollHeight;
  }, [messages, isStreaming]);

  function handleMessagesScroll(): void {
    const container = scrollContainerRef.current;
    if (!container) {
      return;
    }
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom < 64;
  }

  function submitFollowUp(): void {
    const trimmed = followUpInput.trim();
    if (!trimmed || isStreaming) {
      return;
    }

    if (!hasCredits) {
      toast.error(t.chat.noCreditsWarning);
      return;
    }

    shouldAutoScrollRef.current = true;
    clearError();
    setFollowUpInput("");

    void sendMessage(
      { text: trimmed },
      {
        body: {
          conversationId: item.id,
          storeProfileId: savedStoreProfileId,
          locale,
        },
      },
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    submitFollowUp();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      submitFollowUp();
    }
  }

  async function handleCopyTranscript(): Promise<void> {
    const formatted = messages
      .map((msg) => {
        const text = getMessageText(msg);
        if (!text) {
          return "";
        }
        const speaker =
          msg.role === "user" ? t.chat.youLabel : t.chat.assistantLabel;
        return `${speaker}:\n${text}`;
      })
      .filter((entry) => entry.length > 0)
      .join("\n\n---\n\n");

    if (!formatted) {
      return;
    }

    try {
      await navigator.clipboard.writeText(formatted);
      toast.success(t.generations.copiedToast);
    } catch {
      toast.error(t.chat.genericError);
    }
  }

  return (
    <>
      <DialogHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{t.generations.types[item.type]}</Badge>
          <Badge variant="outline">
            {item.creditsUsed}{" "}
            {item.creditsUsed === 1
              ? t.common.creditSingular
              : t.common.creditPlural}
          </Badge>
          {savedStoreName ? (
            <Badge variant="outline">
              {t.generations.storeLabel}: {savedStoreName}
            </Badge>
          ) : null}
          {savedModel ? (
            <Badge variant="outline">
              {t.generations.modelLabel}: {savedModel}
            </Badge>
          ) : null}
        </div>
        <DialogTitle>{t.generations.detailTitle}</DialogTitle>
        <DialogDescription className="flex flex-wrap items-center gap-2">
          <span>{formatUtcTimestamp(item.createdAt, locale)} UTC</span>
          {item.sourceUrl ? (
            <>
              <span>·</span>
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-full items-center gap-1 text-primary hover:underline"
              >
                <span className="truncate">{item.sourceUrl}</span>
                <ExternalLink className="size-3 shrink-0" />
              </a>
            </>
          ) : null}
        </DialogDescription>
      </DialogHeader>

      <div className="flex min-w-0 flex-col gap-3">
        <div
          ref={scrollContainerRef}
          onScroll={handleMessagesScroll}
          className="flex max-h-[380px] min-h-[220px] min-w-0 flex-col gap-3 overflow-x-hidden overflow-y-auto rounded-lg border border-border bg-background p-3.5"
        >
          {messages.map((message) => {
            const isUser = message.role === "user";
            const content = getMessageText(message);

            return (
              <div
                key={message.id}
                className={
                  isUser
                    ? "flex min-w-0 justify-end gap-2"
                    : "flex min-w-0 justify-start gap-2"
                }
              >
                {!isUser ? (
                  <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Bot className="size-3.5" />
                  </div>
                ) : null}

                <div
                  className={
                    isUser
                      ? "min-w-0 max-w-[85%] rounded-xl bg-primary px-3 py-2 text-sm leading-6 text-primary-foreground break-words whitespace-pre-wrap"
                      : "min-w-0 max-w-[90%] overflow-hidden rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm text-foreground"
                  }
                >
                  <div
                    className={
                      isUser
                        ? "mb-1 text-[11px] font-medium text-primary-foreground/80"
                        : "mb-1.5 text-[11px] font-medium text-muted-foreground"
                    }
                  >
                    {isUser ? t.chat.youLabel : t.chat.assistantLabel}
                  </div>
                  {content ? (
                    isUser ? (
                      content
                    ) : (
                      <MarkdownContent content={content} />
                    )
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Loader2 className="size-3 animate-spin" />
                      {t.chat.thinking}
                    </span>
                  )}
                </div>

                {isUser ? (
                  <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
                    <UserIcon className="size-3.5" />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        {!hasCredits ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {t.chat.noCreditsWarning}
          </p>
        ) : null}

        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <Textarea
            value={followUpInput}
            onChange={(event) => setFollowUpInput(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t.generations.followUpPlaceholder}
            rows={2}
            disabled={isStreaming || !hasCredits}
            className="min-h-[60px] resize-none"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              {isStreaming ? (
                <>
                  <Loader2 className="size-3 animate-spin text-primary" />
                  <span className="text-primary">{t.chat.thinking}</span>
                </>
              ) : (
                <>
                  <Coins className="size-3.5 text-primary" />
                  <span>
                    {credits} {t.dashboard.creditsAvailable}
                  </span>
                </>
              )}
            </span>

            {isStreaming ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void stop()}
              >
                <Square className="size-3.5 fill-current" />
                <span>{t.chat.stop}</span>
              </Button>
            ) : (
              <Button
                type="submit"
                size="sm"
                disabled={!followUpInput.trim() || !hasCredits}
              >
                <Send className="size-3.5" />
                <span>{t.chat.send}</span>
              </Button>
            )}
          </div>
        </form>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void handleCopyTranscript()}
        >
          <Copy className="size-3.5" />
          <span>{t.generations.copyResponse}</span>
        </Button>
        <Button type="button" size="sm" onClick={onClose}>
          {t.common.close}
        </Button>
      </DialogFooter>
    </>
  );
}

function extractSeoDiagnostic(item: GenerationItem): {
  diagnostic: SeoDiagnosticResult;
  scraped: ScrapedSignalsSummary | null;
} | null {
  if (item.type !== "seo_diagnostic" || !item.result) {
    return null;
  }

  const parsed = seoDiagnosticSchema.safeParse(item.result.diagnostic);
  if (!parsed.success) {
    return null;
  }

  const rawScraped = item.result.scraped;
  let scraped: ScrapedSignalsSummary | null = null;
  if (rawScraped && typeof rawScraped === "object") {
    const candidate = rawScraped as Record<string, unknown>;
    scraped = {
      imageCount:
        typeof candidate.imageCount === "number"
          ? candidate.imageCount
          : undefined,
      imagesMissingAlt:
        typeof candidate.imagesMissingAlt === "number"
          ? candidate.imagesMissingAlt
          : undefined,
      hasProductSchema:
        typeof candidate.hasProductSchema === "boolean"
          ? candidate.hasProductSchema
          : undefined,
      scrapeMethod:
        typeof candidate.scrapeMethod === "string"
          ? candidate.scrapeMethod
          : undefined,
    };
  }

  return { diagnostic: parsed.data, scraped };
}

interface GenerationSeoDiagnosticDetailProps {
  item: GenerationItem;
  diagnostic: SeoDiagnosticResult;
  scraped: ScrapedSignalsSummary | null;
  onClose: () => void;
}

function GenerationSeoDiagnosticDetail({
  item,
  diagnostic,
  scraped,
  onClose,
}: GenerationSeoDiagnosticDetailProps): ReactElement {
  const { locale, t } = useI18n();
  const savedStoreName = getStringField(item.result, "storeName");
  const savedModel = getStringField(item.result, "model");

  async function handleCopyReport(): Promise<void> {
    try {
      await navigator.clipboard.writeText(
        formatDiagnosticAsMarkdown(diagnostic, item.sourceUrl),
      );
      toast.success(t.generations.copiedToast);
    } catch {
      toast.error(t.seo.genericError);
    }
  }

  return (
    <>
      <DialogHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{t.generations.types[item.type]}</Badge>
          <Badge variant="outline">
            {item.creditsUsed}{" "}
            {item.creditsUsed === 1
              ? t.common.creditSingular
              : t.common.creditPlural}
          </Badge>
          {savedStoreName ? (
            <Badge variant="outline">
              {t.generations.storeLabel}: {savedStoreName}
            </Badge>
          ) : null}
          {savedModel ? (
            <Badge variant="outline">
              {t.generations.modelLabel}: {savedModel}
            </Badge>
          ) : null}
        </div>
        <DialogTitle>{t.generations.detailTitle}</DialogTitle>
        <DialogDescription className="flex flex-wrap items-center gap-2">
          <span>{formatUtcTimestamp(item.createdAt, locale)} UTC</span>
          {item.sourceUrl ? (
            <>
              <span>·</span>
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-full items-center gap-1 text-primary hover:underline"
              >
                <span className="truncate">{item.sourceUrl}</span>
                <ExternalLink className="size-3 shrink-0" />
              </a>
            </>
          ) : null}
        </DialogDescription>
      </DialogHeader>

      <div className="max-h-[480px] min-w-0 overflow-x-hidden overflow-y-auto pr-1">
        <SeoDiagnosticCards data={diagnostic} scraped={scraped} />
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void handleCopyReport()}
        >
          <Copy className="size-3.5" />
          <span>{t.generations.copyResponse}</span>
        </Button>
        <Button type="button" size="sm" onClick={onClose}>
          {t.common.close}
        </Button>
      </DialogFooter>
    </>
  );
}

function extractRagQaDetail(item: GenerationItem): {
  reply: string;
  citations: RagCitation[];
  matchedCount: number;
} | null {
  if (item.type !== "rag_qa" || !item.result) {
    return null;
  }

  const reply = getStringField(item.result, "reply");
  if (!reply) {
    return null;
  }

  const parsedCitations = ragCitationSchema
    .array()
    .safeParse(item.result.citations);
  const citations = parsedCitations.success ? parsedCitations.data : [];
  const matchedCount =
    typeof item.result.matchedCount === "number"
      ? item.result.matchedCount
      : citations.length;

  return { reply, citations, matchedCount };
}

interface GenerationRagDetailProps {
  item: GenerationItem;
  reply: string;
  citations: RagCitation[];
  matchedCount: number;
  onClose: () => void;
}

function GenerationRagDetail({
  item,
  reply,
  citations,
  matchedCount,
  onClose,
}: GenerationRagDetailProps): ReactElement {
  const { locale, t } = useI18n();
  const savedStoreName = getStringField(item.result, "storeName");
  const savedModel = getStringField(item.result, "model");

  async function handleCopyRag(): Promise<void> {
    const sourceLines = citations.map(
      (c) =>
        `[${c.index}] ${c.documentTitle} (${Math.round(c.similarity * 100)}%)\n${c.content}`,
    );
    const formatted = [
      `${t.generations.promptLabel}:\n${item.prompt}`,
      `${t.generations.responseLabel}:\n${reply}`,
      sourceLines.length > 0
        ? `${t.rag.citationsHeading}:\n${sourceLines.join("\n\n")}`
        : "",
    ]
      .filter((section) => section.length > 0)
      .join("\n\n---\n\n");

    try {
      await navigator.clipboard.writeText(formatted);
      toast.success(t.generations.copiedToast);
    } catch {
      toast.error(t.rag.genericError);
    }
  }

  return (
    <>
      <DialogHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{t.generations.types[item.type]}</Badge>
          <Badge variant="outline">
            {item.creditsUsed}{" "}
            {item.creditsUsed === 1
              ? t.common.creditSingular
              : t.common.creditPlural}
          </Badge>
          {savedStoreName ? (
            <Badge variant="outline">
              {t.generations.storeLabel}: {savedStoreName}
            </Badge>
          ) : null}
          {savedModel ? (
            <Badge variant="outline">
              {t.generations.modelLabel}: {savedModel}
            </Badge>
          ) : null}
        </div>
        <DialogTitle>{t.generations.detailTitle}</DialogTitle>
        <DialogDescription>
          {formatUtcTimestamp(item.createdAt, locale)} UTC
        </DialogDescription>
      </DialogHeader>

      <div className="flex max-h-[460px] min-w-0 flex-col gap-3 overflow-x-hidden overflow-y-auto pr-1">
        <div className="rounded-lg border border-border bg-muted/40 p-3">
          <div className="mb-1 text-[11px] font-medium text-muted-foreground">
            {t.generations.promptLabel}
          </div>
          <p className="text-sm leading-6 break-words text-foreground">
            {item.prompt}
          </p>
        </div>

        <div className="min-w-0 overflow-hidden rounded-lg border border-border bg-card p-4">
          <div className="mb-2 text-[11px] font-medium text-muted-foreground">
            {t.generations.responseLabel}
          </div>
          <MarkdownContent content={reply} />
          <RagCitationsList
            citations={citations}
            matchedCount={matchedCount}
          />
        </div>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void handleCopyRag()}
        >
          <Copy className="size-3.5" />
          <span>{t.generations.copyResponse}</span>
        </Button>
        <Button type="button" size="sm" onClick={onClose}>
          {t.common.close}
        </Button>
      </DialogFooter>
    </>
  );
}

interface GenerationDetailDialogProps {
  item: GenerationItem | null;
  credits: number;
  onClose: () => void;
}

export function GenerationDetailDialog({
  item,
  credits,
  onClose,
}: GenerationDetailDialogProps): ReactElement {
  const extractedDiagnostic = item ? extractSeoDiagnostic(item) : null;
  const extractedRag = item ? extractRagQaDetail(item) : null;

  return (
    <Dialog
      open={Boolean(item)}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent className="overflow-hidden sm:max-w-3xl">
        {item ? (
          extractedDiagnostic ? (
            <GenerationSeoDiagnosticDetail
              key={item.id}
              item={item}
              diagnostic={extractedDiagnostic.diagnostic}
              scraped={extractedDiagnostic.scraped}
              onClose={onClose}
            />
          ) : extractedRag ? (
            <GenerationRagDetail
              key={item.id}
              item={item}
              reply={extractedRag.reply}
              citations={extractedRag.citations}
              matchedCount={extractedRag.matchedCount}
              onClose={onClose}
            />
          ) : (
            <GenerationDetailThread
              key={item.id}
              item={item}
              credits={credits}
              onClose={onClose}
            />
          )
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
