import type { ReactElement } from "react";

import { cn } from "@/lib/utils";

interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className }: BrandMarkProps): ReactElement {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("size-7 shrink-0", className)}
    >
      <rect
        x="1"
        y="1"
        width="30"
        height="30"
        rx="7"
        fill="#18181b"
        stroke="#ffffff"
        strokeOpacity="0.14"
        strokeWidth="1"
      />
      <path
        d="M12.5 10.5V8.75A3.5 3.5 0 0 1 19.5 8.75V10.5"
        stroke="#ffffff"
        strokeOpacity="0.78"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <rect
        x="7.5"
        y="10.5"
        width="17"
        height="14.5"
        rx="3"
        fill="#ffffff"
        fillOpacity="0.05"
        stroke="#ffffff"
        strokeOpacity="0.34"
        strokeWidth="1.35"
      />
      <path
        d="M6 18.25H10.75L13.4 13.5L16.4 22L19 16L21.4 18.25H26"
        stroke="#ef4444"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="24.5" cy="7.5" r="2.1" fill="#ef4444" />
    </svg>
  );
}

interface BrandLogoProps {
  className?: string;
  markClassName?: string;
  showWordmark?: boolean;
}

export function BrandLogo({
  className,
  markClassName,
  showWordmark = true,
}: BrandLogoProps): ReactElement {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 font-semibold tracking-tight text-foreground",
        className,
      )}
    >
      <BrandMark className={markClassName} />
      {showWordmark ? (
        <span className="inline-flex items-baseline gap-1 text-[15px]">
          <span>ShopPulse</span>
          <span className="font-bold text-primary">AI</span>
        </span>
      ) : null}
    </span>
  );
}
