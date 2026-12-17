"use client";

import type { FormEvent, KeyboardEvent, ReactElement } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  Bot,
  Coins,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Store,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";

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
import { Textarea } from "@/components/ui/textarea";
import type { StoreProfileItem } from "@/types/dashboard";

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
    // Plain text error message
  }

  return raw;
}

interface AiChatPanelProps {
  storeProfiles: StoreProfileItem[];
  credits: number;
}

export function AiChatPanel({
  storeProfiles,
  credits,
}: AiChatPanelProps): ReactElement {
  const router = useRouter();
  const { locale, t } = useI18n();
  const [input, setInput] = useState<string>("");
  const [conversationId, setConversationId] = useState<string>(() =>
    crypto.randomUUID(),
  );
  const [selectedStoreId, setSelectedStoreId] = useState<string>(
    storeProfiles[0]?.id ?? "",
  );
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const shouldAutoScrollRef = useRef<boolean>(true);

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/chat" }),
    [],
  );

  const { messages, sendMessage, stop, status, setMessages, clearError } =
    useChat({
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

  function submitText(text: string): void {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) {
      return;
    }

    if (!hasCredits) {
      toast.error(t.chat.noCreditsWarning);
      return;
    }

    shouldAutoScrollRef.current = true;
    clearError();
    setInput("");

    void sendMessage(
      { text: trimmed },
      {
        body: {
          conversationId,
          storeProfileId: selectedStoreId || null,
          locale,
        },
      },
    );
  }

  function handleFormSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    submitText(input);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submitText(input);
    }
  }

  function handleClearChat(): void {
    if (isStreaming) {
      void stop();
    }
    setMessages([]);
    setConversationId(crypto.randomUUID());
    clearError();
  }

  return (
    <Card>
      <CardHeader className="border-b border-border/70">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Sparkles className="size-4" />
          </div>
          <div className="flex flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle>{t.chat.title}</CardTitle>
              <Badge variant="secondary" className="gap-1">
                <Coins className="size-3 text-primary" />
                {t.chat.costBadge}
              </Badge>
            </div>
            <CardDescription>{t.chat.description}</CardDescription>
          </div>
        </div>

        <CardAction className="flex items-center gap-2">
          {messages.length > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearChat}
            >
              <RotateCcw className="size-3.5" />
              <span>{t.chat.clearChat}</span>
            </Button>
          ) : null}
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-4 pt-1">
        {storeProfiles.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
              <Store className="size-3.5 text-primary" />
              {t.chat.storeContextLabel}:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="xs"
                variant={selectedStoreId === "" ? "default" : "outline"}
                onClick={() => setSelectedStoreId("")}
              >
                {t.chat.noStoreContext}
              </Button>
              {storeProfiles.map((profile) => (
                <Button
                  key={profile.id}
                  type="button"
                  size="xs"
                  variant={selectedStoreId === profile.id ? "default" : "outline"}
                  onClick={() => setSelectedStoreId(profile.id)}
                >
                  {profile.name}
                </Button>
              ))}
            </div>
          </div>
        ) : null}

        <div
          ref={scrollContainerRef}
          onScroll={handleMessagesScroll}
          className="flex max-h-[420px] min-h-[260px] min-w-0 flex-col gap-3 overflow-x-hidden overflow-y-auto rounded-lg border border-border bg-background/60 p-4"
        >
          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 py-6 text-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Bot className="size-5" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-foreground">
                  {t.chat.emptyTitle}
                </p>
                <p className="max-w-md text-xs text-muted-foreground">
                  {t.chat.emptyDescription}
                </p>
              </div>
              <div className="grid w-full max-w-2xl gap-2 sm:grid-cols-3">
                {t.chat.starterPrompts.map((promptText) => (
                  <button
                    key={promptText}
                    type="button"
                    disabled={isStreaming || !hasCredits}
                    onClick={() => submitText(promptText)}
                    className="rounded-lg border border-border bg-card p-3 text-left text-xs leading-5 text-muted-foreground transition-colors hover:border-primary/40 hover:bg-accent/50 hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
                  >
                    {promptText}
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
                        ? "min-w-0 max-w-[82%] rounded-xl bg-primary px-3.5 py-2.5 text-sm leading-6 text-primary-foreground break-words whitespace-pre-wrap"
                        : "min-w-0 max-w-[88%] overflow-hidden rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground"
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
                    <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
                      <UserIcon className="size-3.5" />
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>

        {!hasCredits ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
          >
            {t.chat.noCreditsWarning}
          </p>
        ) : null}

        <form onSubmit={handleFormSubmit} className="flex flex-col gap-2">
          <Textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t.chat.inputPlaceholder}
            rows={2}
            disabled={isStreaming || !hasCredits}
            className="min-h-[68px] resize-none"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {isStreaming ? (
                <span className="inline-flex items-center gap-1.5 text-primary">
                  <Loader2 className="size-3 animate-spin" />
                  {t.chat.thinking}
                </span>
              ) : (
                `${credits} ${t.dashboard.creditsAvailable}`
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
                disabled={!input.trim() || !hasCredits}
              >
                <Send className="size-3.5" />
                <span>{t.chat.send}</span>
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
