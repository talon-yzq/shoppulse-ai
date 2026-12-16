"use client";

import type { ReactElement } from "react";
import { useState, useTransition } from "react";
import { Coins, CreditCard, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { createCheckoutSessionAction } from "@/actions/billing";
import { useI18n } from "@/components/shared/i18n-provider";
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
import {
  CREDIT_PACKS,
  formatUsdFromCents,
  type CreditPackId,
} from "@/lib/billing";

export function BuyCreditsDialog(): ReactElement {
  const { t } = useI18n();
  const [open, setOpen] = useState<boolean>(false);
  const [loadingPackId, setLoadingPackId] = useState<CreditPackId | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSelectPack(packId: CreditPackId): void {
    setLoadingPackId(packId);
    startTransition(async () => {
      const result = await createCheckoutSessionAction(packId);

      if (!result.success) {
        setLoadingPackId(null);
        toast.error(result.error);
        return;
      }

      window.location.assign(result.data.url);
    });
  }

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <CreditCard className="size-4" />
        <span>{t.billing.buyCredits}</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t.billing.dialogTitle}</DialogTitle>
            <DialogDescription>{t.billing.dialogDescription}</DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3">
            {CREDIT_PACKS.map((pack) => {
              const packCopy = t.billing.packs[pack.id];
              const isThisLoading = isPending && loadingPackId === pack.id;
              const perCredit = (pack.amountCents / 100 / pack.credits).toFixed(
                3,
              );

              return (
                <div
                  key={pack.id}
                  className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-card p-4 transition-colors data-[popular=true]:border-primary/50 data-[popular=true]:bg-primary/[0.03] sm:flex-row sm:items-center"
                  data-popular={pack.popular ? "true" : "false"}
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">
                        {packCopy.name}
                      </span>
                      {pack.popular ? (
                        <Badge>{t.billing.popularBadge}</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {packCopy.subtitle}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-medium text-foreground">
                        <Coins className="size-3.5 text-primary" />
                        +{pack.credits} {t.common.creditsUnit}
                      </span>
                      <span>·</span>
                      <span>
                        ${perCredit} {t.billing.perCreditUnit}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <div className="flex items-baseline gap-1">
                      <span className="text-xl font-semibold text-foreground">
                        {formatUsdFromCents(pack.amountCents)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {t.billing.oneTime}
                      </span>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant={pack.popular ? "default" : "outline"}
                      disabled={isPending}
                      onClick={() => handleSelectPack(pack.id)}
                    >
                      {isThisLoading ? (
                        <>
                          <Loader2 className="size-3.5 animate-spin" />
                          <span>{t.billing.redirectingCheckout}</span>
                        </>
                      ) : (
                        <span>{t.billing.choosePack}</span>
                      )}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          <DialogFooter className="items-center sm:justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="size-3.5 shrink-0 text-primary" />
              <span>{t.billing.secureStripeNote}</span>
            </span>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
