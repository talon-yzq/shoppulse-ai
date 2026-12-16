"use client";

import type { ReactElement } from "react";
import { ArrowDownLeft, ArrowUpRight, Receipt } from "lucide-react";

import { useI18n } from "@/components/shared/i18n-provider";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatUsdFromCents } from "@/lib/billing";
import type { Locale } from "@/lib/i18n";
import type { CreditTransactionItem } from "@/types/dashboard";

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

interface CreditLedgerPanelProps {
  initialTransactions: CreditTransactionItem[];
}

export function CreditLedgerPanel({
  initialTransactions,
}: CreditLedgerPanelProps): ReactElement {
  const { locale, t } = useI18n();

  return (
    <Card>
      <CardHeader className="border-b border-border/70">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Receipt className="size-4" />
          </div>
          <div className="flex flex-col gap-0.5">
            <CardTitle>{t.billing.ledgerTitle}</CardTitle>
            <CardDescription>{t.billing.ledgerDescription}</CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-1">
        {initialTransactions.length === 0 ? (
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
            {initialTransactions.map((tx) => {
              const isCreditIn = tx.delta >= 0;
              return (
                <div
                  key={tx.id}
                  className="flex flex-col justify-between gap-2 p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
                      {isCreditIn ? (
                        <ArrowDownLeft className="size-4 text-primary" />
                      ) : (
                        <ArrowUpRight className="size-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex flex-col gap-0.5">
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
                        ? "text-sm font-semibold text-primary"
                        : "text-sm font-medium text-muted-foreground"
                    }
                  >
                    {isCreditIn ? `+${tx.delta}` : tx.delta}{" "}
                    {t.common.creditsUnit}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
