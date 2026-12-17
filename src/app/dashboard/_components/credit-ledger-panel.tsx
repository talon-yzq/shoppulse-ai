"use client";

import type { ReactElement } from "react";
import { useCallback, useEffect, useState, useTransition } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  History,
  Loader2,
  Receipt,
} from "lucide-react";
import { toast } from "sonner";

import {
  getCreditTransactionsAction,
  type CreditHistoryFilter,
} from "@/actions/billing";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { formatUsdFromCents } from "@/lib/billing";
import type { Locale } from "@/lib/i18n";
import type { CreditTransactionItem } from "@/types/dashboard";

const HISTORY_FILTERS: readonly CreditHistoryFilter[] = [
  "all",
  "ai_usage",
  "stripe_topup",
  "refund",
];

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

interface TransactionRowProps {
  tx: CreditTransactionItem;
  showDescription?: boolean;
}

function TransactionRow({
  tx,
  showDescription = false,
}: TransactionRowProps): ReactElement {
  const { locale, t } = useI18n();
  const isCreditIn = tx.delta >= 0;

  return (
    <div className="flex flex-col justify-between gap-2 p-3.5 sm:flex-row sm:items-center">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
          {isCreditIn ? (
            <ArrowDownLeft className="size-4 text-primary" />
          ) : (
            <ArrowUpRight className="size-4 text-muted-foreground" />
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-foreground">
              {t.billing.types[tx.type]}
            </span>
            {tx.amountCents !== null ? (
              <Badge variant="outline">
                {formatUsdFromCents(tx.amountCents)}
              </Badge>
            ) : null}
          </div>
          {showDescription && tx.description ? (
            <p className="truncate text-xs text-foreground/80">
              {tx.description}
            </p>
          ) : null}
          <span className="text-xs text-muted-foreground">
            {formatUtcTimestamp(tx.createdAt, locale)} UTC ·{" "}
            {t.billing.balanceAfterLabel}: {tx.balanceAfter}{" "}
            {t.common.creditsUnit}
          </span>
        </div>
      </div>

      <span
        className={
          isCreditIn
            ? "shrink-0 text-sm font-semibold text-primary"
            : "shrink-0 text-sm font-medium text-muted-foreground"
        }
      >
        {isCreditIn ? `+${tx.delta}` : tx.delta} {t.common.creditsUnit}
      </span>
    </div>
  );
}

interface CreditLedgerPanelProps {
  initialTransactions: CreditTransactionItem[];
  totalTransactions: number;
}

export function CreditLedgerPanel({
  initialTransactions,
  totalTransactions,
}: CreditLedgerPanelProps): ReactElement {
  const { t } = useI18n();
  const [historyOpen, setHistoryOpen] = useState<boolean>(false);
  const [activeFilter, setActiveFilter] = useState<CreditHistoryFilter>("all");
  const [historyItems, setHistoryItems] = useState<CreditTransactionItem[]>([]);
  const [historyTotal, setHistoryTotal] = useState<number>(totalTransactions);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(false);
  const [isLoading, startTransition] = useTransition();

  const latestFive = initialTransactions.slice(0, 5);

  const loadHistory = useCallback(
    (filter: CreditHistoryFilter, page: number, append: boolean) => {
      startTransition(async () => {
        const result = await getCreditTransactionsAction({
          filter,
          page,
          pageSize: 15,
        });

        if (!result.success) {
          toast.error(result.error);
          return;
        }

        setHistoryItems((prev) =>
          append ? [...prev, ...result.data.items] : result.data.items,
        );
        setHistoryTotal(result.data.total);
        setCurrentPage(result.data.page);
        setHasMore(result.data.hasMore);
      });
    },
    [],
  );

  useEffect(() => {
    if (!historyOpen) {
      return;
    }
    loadHistory(activeFilter, 1, false);
  }, [historyOpen, activeFilter, loadHistory]);

  function getFilterLabel(filter: CreditHistoryFilter): string {
    if (filter === "all") {
      return t.billing.filterAll;
    }
    return t.billing.types[filter];
  }

  return (
    <>
      <Card>
        <CardHeader className="border-b border-border/70">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Receipt className="size-4" />
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle>{t.billing.ledgerTitle}</CardTitle>
                {totalTransactions > 5 ? (
                  <Badge variant="secondary">
                    {t.billing.showingLatestHint}
                  </Badge>
                ) : null}
              </div>
              <CardDescription>{t.billing.ledgerDescription}</CardDescription>
            </div>
          </div>

          {totalTransactions > 0 ? (
            <CardAction>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setHistoryOpen(true)}
              >
                <History className="size-3.5" />
                <span>
                  {t.billing.viewHistory} ({totalTransactions})
                </span>
              </Button>
            </CardAction>
          ) : null}
        </CardHeader>

        <CardContent className="pt-1">
          {latestFive.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/30 px-6 py-8 text-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Receipt className="size-5" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium text-foreground">
                  {t.billing.ledgerEmptyTitle}
                </p>
                <p className="max-w-sm text-xs text-muted-foreground">
                  {t.billing.ledgerEmptyDescription}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-border/70 rounded-lg border border-border">
              {latestFive.map((tx) => (
                <TransactionRow key={tx.id} tx={tx} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="overflow-hidden sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t.billing.historyDialogTitle}</DialogTitle>
            <DialogDescription>
              {t.billing.historyDialogDescription}
            </DialogDescription>
          </DialogHeader>

          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {HISTORY_FILTERS.map((filter) => (
                  <Button
                    key={filter}
                    type="button"
                    size="xs"
                    variant={activeFilter === filter ? "default" : "outline"}
                    onClick={() => setActiveFilter(filter)}
                  >
                    {getFilterLabel(filter)}
                  </Button>
                ))}
              </div>
              <span className="text-xs text-muted-foreground">
                {historyItems.length} / {historyTotal}
              </span>
            </div>

            <div className="max-h-[400px] min-h-[200px] overflow-y-auto rounded-lg border border-border bg-background">
              {isLoading && historyItems.length === 0 ? (
                <div className="flex flex-col gap-3 p-4">
                  <Skeleton className="h-14 w-full rounded-lg" />
                  <Skeleton className="h-14 w-full rounded-lg" />
                  <Skeleton className="h-14 w-full rounded-lg" />
                </div>
              ) : historyItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
                  <Receipt className="size-6 text-muted-foreground" />
                  <p className="text-sm font-medium text-foreground">
                    {t.billing.ledgerEmptyTitle}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col divide-y divide-border/70">
                  {historyItems.map((tx) => (
                    <TransactionRow key={tx.id} tx={tx} showDescription />
                  ))}
                </div>
              )}
            </div>

            {hasMore ? (
              <div className="flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isLoading}
                  onClick={() =>
                    loadHistory(activeFilter, currentPage + 1, true)
                  }
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      <span>{t.billing.loadingHistory}</span>
                    </>
                  ) : (
                    <span>{t.billing.loadMore}</span>
                  )}
                </Button>
              </div>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              size="sm"
              onClick={() => setHistoryOpen(false)}
            >
              {t.common.close}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
