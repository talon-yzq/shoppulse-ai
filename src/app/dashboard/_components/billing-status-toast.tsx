"use client";

import { useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { useI18n } from "@/components/shared/i18n-provider";

export function BillingStatusToast(): null {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { t } = useI18n();
  const handledStatusRef = useRef<string | null>(null);

  const billingStatus = searchParams.get("billing");
  const sessionId = searchParams.get("session_id");

  useEffect(() => {
    if (!billingStatus) {
      return;
    }

    const dedupeKey = `${billingStatus}:${sessionId ?? ""}`;
    if (handledStatusRef.current === dedupeKey) {
      return;
    }
    handledStatusRef.current = dedupeKey;

    if (billingStatus === "success") {
      toast.success(t.billing.toastSuccess);
      router.replace("/dashboard", { scroll: false });
      router.refresh();
      const refreshTimer = window.setTimeout(() => {
        router.refresh();
      }, 1500);

      return () => {
        window.clearTimeout(refreshTimer);
      };
    }

    if (billingStatus === "canceled") {
      toast.info(t.billing.toastCanceled);
      router.replace("/dashboard", { scroll: false });
    }
  }, [billingStatus, sessionId, router, t.billing.toastCanceled, t.billing.toastSuccess]);

  return null;
}
