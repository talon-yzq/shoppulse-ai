"use client";

import type { ReactElement } from "react";
import { Languages } from "lucide-react";

import { useI18n } from "@/components/shared/i18n-provider";
import { Button } from "@/components/ui/button";

export function LanguageToggle(): ReactElement {
  const { locale, t, isSwitching, setLocale } = useI18n();

  function handleToggle(): void {
    setLocale(locale === "zh" ? "en" : "zh");
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleToggle}
      disabled={isSwitching}
      aria-label={t.common.switchLanguage}
      title={t.common.switchLanguage}
      className="h-8 gap-1.5 px-2.5 text-xs font-medium"
    >
      <Languages className="size-3.5" />
      <span>{t.common.languageShort}</span>
    </Button>
  );
}
