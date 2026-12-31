"use client";

import type { ReactElement } from "react";
import { useEffect } from "react";
import Link from "next/link";
import * as Sentry from "@sentry/nextjs";
import { AlertTriangle, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";

interface DashboardErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function DashboardError({
  error,
  reset,
}: DashboardErrorProps): ReactElement {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 py-12 text-foreground">
      <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-xl border border-border bg-card p-6 text-center">
        <div className="flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangle className="size-5" />
        </div>
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold text-foreground">
            Dashboard temporarily unavailable
          </h2>
          <p className="text-sm text-muted-foreground">
            We recorded this error automatically. You can retry loading your
            workspace below.
          </p>
          {error.digest ? (
            <p className="mt-1 font-mono text-xs text-muted-foreground">
              Ref: {error.digest}
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" onClick={() => reset()}>
            <RotateCcw className="size-3.5" />
            <span>Retry</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href="/" />}
          >
            Back to Home
          </Button>
        </div>
      </div>
    </div>
  );
}
