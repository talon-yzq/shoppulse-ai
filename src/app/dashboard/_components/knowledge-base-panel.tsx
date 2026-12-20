"use client";

import type {
  ChangeEvent,
  FormEvent,
  KeyboardEvent,
  ReactElement,
} from "react";
import {
  useEffect,
  useMemo,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  BookOpen,
  Bot,
  Coins,
  Database,
  FilePlus2,
  FileText,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Store,
  Trash2,
  Upload,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  createKnowledgeDocumentAction,
  deleteKnowledgeDocumentAction,
  seedSamplePoliciesAction,
} from "@/actions/knowledge";
import { RagCitationsList } from "@/app/dashboard/_components/rag-citations-list";
import { useI18n } from "@/components/shared/i18n-provider";
import { MarkdownContent } from "@/components/shared/markdown-content";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  KNOWLEDGE_CATEGORY_OPTIONS,
  MAX_KNOWLEDGE_DOC_CHARS,
  type KnowledgeCategoryOption,
  type RagMessageMetadata,
} from "@/lib/validations/knowledge";
import type { KnowledgeDocumentItem, StoreProfileItem } from "@/types/dashboard";

type RagUIMessage = UIMessage<RagMessageMetadata>;

type OptimisticDocAction =
  | { type: "delete"; id: string }
  | { type: "prepend"; items: KnowledgeDocumentItem[] };

function getMessageText(message: RagUIMessage): string {
  return message.parts
    .filter(
      (part): part is { type: "text"; text: string } =>
        part.type === "text" && typeof part.text === "string",
    )
    .map((part) => part.text)
    .join("");
}

function parseErrorMessage(error: Error, fallback: string): string {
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
    // Plain text fallback
  }

  return raw;
}

interface KnowledgeBasePanelProps {
  initialDocuments: KnowledgeDocumentItem[];
  storeProfiles: StoreProfileItem[];
  credits: number;
}

export function KnowledgeBasePanel({
  initialDocuments,
  storeProfiles,
  credits,
}: KnowledgeBasePanelProps): ReactElement {
  const router = useRouter();
  const { locale, t } = useI18n();
  const [isMutatingDoc, startDocTransition] = useTransition();
  const [isSeeding, setIsSeeding] = useState<boolean>(false);

  const [optimisticDocs, updateOptimisticDocs] = useOptimistic<
    KnowledgeDocumentItem[],
    OptimisticDocAction
  >(initialDocuments, (current, action) => {
    if (action.type === "delete") {
      return current.filter((doc) => doc.id !== action.id);
    }
    return [...action.items, ...current];
  });

  // Store filter for RAG retrieval
  const [selectedStoreId, setSelectedStoreId] = useState<string>("");

  // Add Document Dialog state
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);
  const [docTitle, setDocTitle] = useState<string>("");
  const [docCategory, setDocCategory] =
    useState<KnowledgeCategoryOption>("shipping");
  const [docStoreId, setDocStoreId] = useState<string>("");
  const [docContent, setDocContent] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // RAG Q&A chat state
  const [questionInput, setQuestionInput] = useState<string>("");
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const shouldAutoScrollRef = useRef<boolean>(true);

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/rag" }),
    [],
  );

  const { messages, sendMessage, stop, status, setMessages, clearError } =
    useChat<RagUIMessage>({
      transport,
      onFinish: () => {
        router.refresh();
      },
      onError: (error) => {
        toast.error(parseErrorMessage(error, t.rag.genericError));
        router.refresh();
      },
    });

  const isStreaming = status === "submitted" || status === "streaming";
  const hasCredits = credits > 0;
  const hasDocuments = optimisticDocs.length > 0;
  const totalChunks = optimisticDocs.reduce(
    (sum, doc) => sum + doc.chunkCount,
    0,
  );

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

  function handleFileSelected(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    void file.text().then((text) => {
      const trimmed = text.trim();
      if (trimmed.length > MAX_KNOWLEDGE_DOC_CHARS) {
        toast.error(t.rag.fileTooLargeError);
        return;
      }
      setDocContent(trimmed);
      if (!docTitle.trim()) {
        setDocTitle(file.name.replace(/\.(md|txt)$/i, ""));
      }
    });
  }

  function handleCreateDocument(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    startDocTransition(async () => {
      const result = await createKnowledgeDocumentAction({
        title: docTitle,
        category: docCategory,
        storeProfileId: docStoreId || null,
        content: docContent,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(t.rag.toastIndexed);
      setDocTitle("");
      setDocContent("");
      setDocCategory("shipping");
      setDocStoreId("");
      setDialogOpen(false);
    });
  }

  function handleImportSamples(): void {
    if (isSeeding || isMutatingDoc) {
      return;
    }
    setIsSeeding(true);
    startDocTransition(async () => {
      try {
        const result = await seedSamplePoliciesAction({
          locale,
          storeProfileId: selectedStoreId || null,
        });

        if (!result.success) {
          toast.error(result.error);
          return;
        }

        toast.success(t.rag.toastSeeded);
      } finally {
        setIsSeeding(false);
      }
    });
  }

  function handleDeleteDocument(id: string): void {
    startDocTransition(async () => {
      updateOptimisticDocs({ type: "delete", id });
      const result = await deleteKnowledgeDocumentAction(id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(t.rag.toastDeleted);
    });
  }

  function submitQuestion(text: string): void {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) {
      return;
    }

    if (!hasDocuments) {
      toast.error(t.rag.qaNeedsDocsHint);
      return;
    }

    if (!hasCredits) {
      toast.error(t.rag.noCreditsWarning);
      return;
    }

    shouldAutoScrollRef.current = true;
    clearError();
    setQuestionInput("");

    void sendMessage(
      { text: trimmed },
      {
        body: {
          storeProfileId: selectedStoreId || null,
          locale,
        },
      },
    );
  }

  function handleQuestionSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    submitQuestion(questionInput);
  }

  function handleQuestionKeyDown(
    event: KeyboardEvent<HTMLTextAreaElement>,
  ): void {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      submitQuestion(questionInput);
    }
  }

  function handleClearQa(): void {
    stop();
    clearError();
    setMessages([]);
  }

  return (
    <>
      <Card>
        <CardHeader className="border-b border-border/80">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Database className="size-4" />
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>{t.rag.title}</CardTitle>
                <Badge
                  variant="outline"
                  className="border-primary/25 bg-primary/10 text-primary"
                >
                  <Coins className="size-3" />
                  <span>{t.rag.costBadge}</span>
                </Badge>
                <Badge variant="secondary">{t.rag.freeIndexingBadge}</Badge>
              </div>
              <CardDescription>{t.rag.description}</CardDescription>
            </div>
          </div>

          <CardAction>
            <div className="flex flex-wrap items-center gap-2">
              {storeProfiles.length > 0 ? (
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground">
                  <Store className="size-3.5 text-primary" />
                  <span className="sr-only">{t.rag.storeScopeLabel}</span>
                  <select
                    value={selectedStoreId}
                    onChange={(event) => setSelectedStoreId(event.target.value)}
                    disabled={isStreaming}
                    className="bg-transparent text-xs font-medium text-foreground outline-none"
                  >
                    <option value="">{t.rag.allStoresOption}</option>
                    {storeProfiles.map((profile) => (
                      <option key={profile.id} value={profile.id}>
                        {profile.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleImportSamples}
                disabled={isSeeding || isMutatingDoc}
              >
                {isSeeding ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Sparkles className="size-3.5 text-primary" />
                )}
                <span>
                  {isSeeding ? t.rag.importingSamples : t.rag.importSamples}
                </span>
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={() => setDialogOpen(true)}
                disabled={isMutatingDoc}
              >
                <Plus className="size-3.5" />
                <span>{t.rag.addDocument}</span>
              </Button>
            </div>
          </CardAction>
        </CardHeader>

        <CardContent className="flex flex-col gap-6 pt-5">
          {/* Indexed Knowledge Documents */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <BookOpen className="size-4 text-primary" />
                <span>{t.rag.documentsTitle}</span>
                <Badge variant="secondary" className="text-xs">
                  {optimisticDocs.length}
                </Badge>
                {totalChunks > 0 ? (
                  <Badge variant="outline" className="text-xs">
                    <Layers className="size-3" />
                    <span>
                      {totalChunks} {t.rag.chunksUnit}
                    </span>
                  </Badge>
                ) : null}
              </div>
            </div>

            {optimisticDocs.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-border bg-muted/20 px-5 py-7 text-center">
                <FilePlus2 className="size-7 text-muted-foreground" />
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-medium text-foreground">
                    {t.rag.emptyDocsTitle}
                  </p>
                  <p className="max-w-lg text-xs leading-5 text-muted-foreground">
                    {t.rag.emptyDocsDescription}
                  </p>
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleImportSamples}
                    disabled={isSeeding || isMutatingDoc}
                  >
                    {isSeeding ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="size-3.5 text-primary" />
                    )}
                    <span>
                      {isSeeding ? t.rag.importingSamples : t.rag.importSamples}
                    </span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setDialogOpen(true)}
                  >
                    <Plus className="size-3.5" />
                    <span>{t.rag.addDocument}</span>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-3">
                {optimisticDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex min-w-0 flex-col justify-between gap-2.5 rounded-xl border border-border bg-background p-3.5"
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <FileText className="size-3.5 shrink-0 text-primary" />
                          <h4 className="truncate text-sm font-semibold text-foreground">
                            {doc.title}
                          </h4>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label={t.rag.deleteDocAria}
                          onClick={() => handleDeleteDocument(doc.id)}
                          disabled={isMutatingDoc}
                          className="shrink-0 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary" className="text-[11px]">
                          {t.rag.categories[doc.category]}
                        </Badge>
                        <Badge variant="outline" className="text-[11px]">
                          {doc.chunkCount} {t.rag.chunksUnit}
                        </Badge>
                        {doc.storeName ? (
                          <Badge variant="outline" className="text-[11px]">
                            {doc.storeName}
                          </Badge>
                        ) : null}
                      </div>

                      <p className="line-clamp-2 text-xs leading-5 text-muted-foreground">
                        {doc.contentPreview}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Grounded RAG Q&A */}
          <div className="flex flex-col gap-3 border-t border-border/80 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Sparkles className="size-4 text-primary" />
                <span>{t.rag.qaTitle}</span>
              </div>
              {messages.length > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={handleClearQa}
                >
                  <RotateCcw className="size-3" />
                  <span>{t.rag.clearQa}</span>
                </Button>
              ) : null}
            </div>

            {!hasCredits ? (
              <p
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {t.rag.noCreditsWarning}
              </p>
            ) : null}

            <div
              ref={scrollContainerRef}
              onScroll={handleMessagesScroll}
              className="flex max-h-[420px] min-h-[200px] min-w-0 flex-col gap-3 overflow-x-hidden overflow-y-auto rounded-xl border border-border bg-background p-4"
            >
              {messages.length === 0 ? (
                <div className="my-auto flex flex-col items-center gap-3 py-4 text-center">
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-semibold text-foreground">
                      {t.rag.qaEmptyTitle}
                    </p>
                    <p className="max-w-lg text-xs leading-5 text-muted-foreground">
                      {hasDocuments
                        ? t.rag.qaEmptyDescription
                        : t.rag.qaNeedsDocsHint}
                    </p>
                  </div>

                  <div className="flex w-full max-w-2xl flex-col gap-2 pt-1">
                    {t.rag.starterQuestions.map((starter) => (
                      <button
                        key={starter}
                        type="button"
                        disabled={isStreaming || !hasDocuments || !hasCredits}
                        onClick={() => submitQuestion(starter)}
                        className="rounded-lg border border-border bg-card px-3 py-2 text-left text-xs text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {starter}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((message) => {
                  const isUser = message.role === "user";
                  const content = getMessageText(message);

                  return (
                    <div
                      key={message.id}
                      className={
                        isUser
                          ? "flex min-w-0 justify-end gap-2.5"
                          : "flex min-w-0 justify-start gap-2.5"
                      }
                    >
                      {!isUser ? (
                        <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                          <Bot className="size-3.5" />
                        </div>
                      ) : null}

                      <div
                        className={
                          isUser
                            ? "min-w-0 max-w-[85%] rounded-xl bg-primary px-3.5 py-2.5 text-sm leading-6 break-words whitespace-pre-wrap text-primary-foreground"
                            : "min-w-0 max-w-[90%] overflow-hidden rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground"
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
                            <Loader2 className="size-3.5 animate-spin text-primary" />
                            <span>{t.rag.searching}</span>
                          </span>
                        )}

                        {!isUser ? (
                          <RagCitationsList
                            citations={message.metadata?.citations}
                            matchedCount={message.metadata?.matchedCount}
                          />
                        ) : null}
                      </div>

                      {isUser ? (
                        <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
                          <UserIcon className="size-3.5" />
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleQuestionSubmit} className="flex flex-col gap-2">
              <Textarea
                value={questionInput}
                onChange={(event) => setQuestionInput(event.target.value)}
                onKeyDown={handleQuestionKeyDown}
                placeholder={t.rag.inputPlaceholder}
                rows={2}
                disabled={isStreaming || !hasDocuments || !hasCredits}
                className="min-h-[60px] resize-none"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  {isStreaming ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin text-primary" />
                      <span className="text-primary">{t.rag.searching}</span>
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
                    variant="outline"
                    size="sm"
                    onClick={() => void stop()}
                  >
                    <Square className="size-3.5 fill-current" />
                    <span>{t.rag.stop}</span>
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    size="sm"
                    disabled={
                      !questionInput.trim() || !hasDocuments || !hasCredits
                    }
                  >
                    <Send className="size-3.5" />
                    <span>{t.rag.ask}</span>
                  </Button>
                )}
              </div>
            </form>
          </div>
        </CardContent>
      </Card>

      {/* Add Document Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{t.rag.dialogTitle}</DialogTitle>
            <DialogDescription>{t.rag.dialogDescription}</DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateDocument} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="rag-doc-title">{t.rag.fieldTitle}</Label>
              <Input
                id="rag-doc-title"
                value={docTitle}
                onChange={(event) => setDocTitle(event.target.value)}
                placeholder={t.rag.fieldTitlePlaceholder}
                required
                minLength={2}
                maxLength={120}
                disabled={isMutatingDoc}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="rag-doc-category">{t.rag.fieldCategory}</Label>
                <select
                  id="rag-doc-category"
                  value={docCategory}
                  onChange={(event) =>
                    setDocCategory(event.target.value as KnowledgeCategoryOption)
                  }
                  disabled={isMutatingDoc}
                  className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {KNOWLEDGE_CATEGORY_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {t.rag.categories[option]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="rag-doc-store">{t.rag.fieldStore}</Label>
                <select
                  id="rag-doc-store"
                  value={docStoreId}
                  onChange={(event) => setDocStoreId(event.target.value)}
                  disabled={isMutatingDoc}
                  className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <option value="">{t.rag.allStoresOption}</option>
                  {storeProfiles.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="rag-doc-content">{t.rag.fieldContent}</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.md,text/plain,text/markdown"
                  onChange={handleFileSelected}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isMutatingDoc}
                >
                  <Upload className="size-3" />
                  <span>{t.rag.uploadFileBtn}</span>
                </Button>
              </div>
              <Textarea
                id="rag-doc-content"
                value={docContent}
                onChange={(event) => setDocContent(event.target.value)}
                placeholder={t.rag.fieldContentPlaceholder}
                rows={7}
                required
                minLength={20}
                maxLength={MAX_KNOWLEDGE_DOC_CHARS}
                disabled={isMutatingDoc}
                className="max-h-60 resize-y"
              />
              <span className="text-right text-[11px] text-muted-foreground">
                {docContent.length.toLocaleString()} /{" "}
                {MAX_KNOWLEDGE_DOC_CHARS.toLocaleString()}
              </span>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDialogOpen(false)}
                disabled={isMutatingDoc}
              >
                {t.common.cancel}
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={
                  isMutatingDoc ||
                  docTitle.trim().length < 2 ||
                  docContent.trim().length < 20
                }
              >
                {isMutatingDoc ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>{t.rag.indexing}</span>
                  </>
                ) : (
                  <>
                    <Database className="size-3.5" />
                    <span>{t.rag.saveAndIndex}</span>
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
