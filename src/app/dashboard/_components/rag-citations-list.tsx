"use client";

import type { ReactElement } from "react";
import { BookOpen, FileCheck2, ShieldAlert } from "lucide-react";

import { useI18n } from "@/components/shared/i18n-provider";
import { Badge } from "@/components/ui/badge";
import type { RagCitation } from "@/lib/validations/knowledge";

interface RagCitationsListProps {
  citations?: RagCitation[];
  matchedCount?: number;
}

export function RagCitationsList({
  citations,
  matchedCount,
}: RagCitationsListProps): ReactElement | null {
  const { t } = useI18n();

  if (citations === undefined && matchedCount === undefined) {
    return null;
  }

  const list = citations ?? [];

  if (list.length === 0) {
    return (
      <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        <ShieldAlert className="size-3.5 shrink-0 text-primary" />
        <span>{t.rag.noCitationsMatched}</span>
      </div>
    );
  }

  return (
    <div className="mt-3 flex min-w-0 flex-col gap-2 border-t border-border/80 pt-2.5">
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
        <FileCheck2 className="size-3.5 text-primary" />
        <span>
          {t.rag.citationsHeading} ({list.length})
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        {list.map((citation) => (
          <details
            key={`${citation.chunkId}-${citation.index}`}
            className="group min-w-0 rounded-lg border border-border bg-background/80 px-3 py-2 text-xs"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="inline-flex size-4 shrink-0 items-center justify-center rounded bg-primary/10 text-[10px] font-semibold text-primary">
                  {citation.index}
                </span>
                <BookOpen className="size-3 shrink-0 text-muted-foreground" />
                <span className="truncate font-medium text-foreground">
                  {citation.documentTitle}
                </span>
                <Badge
                  variant="secondary"
                  className="hidden shrink-0 text-[10px] sm:inline-flex"
                >
                  {t.rag.categories[citation.category]}
                </Badge>
              </div>

              <Badge
                variant="outline"
                className="shrink-0 border-primary/25 bg-primary/5 text-[10px] font-semibold text-primary"
              >
                {Math.round(citation.similarity * 100)}% {t.rag.similarityLabel}
              </Badge>
            </summary>

            <p className="mt-2 border-t border-border/60 pt-2 leading-5 break-words whitespace-pre-wrap text-muted-foreground">
              {citation.content}
            </p>
          </details>
        ))}
      </div>
    </div>
  );
}
