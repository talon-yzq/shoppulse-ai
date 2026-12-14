"use client";

import type { ReactElement, ReactNode } from "react";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useOptimistic,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";

import { setLocaleAction } from "@/actions/locale";
import { getDictionary, type Dictionary, type Locale } from "@/lib/i18n";

interface I18nContextValue {
  locale: Locale;
  t: Dictionary;
  isSwitching: boolean;
  setLocale: (nextLocale: Locale) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

interface I18nProviderProps {
  initialLocale: Locale;
  children: ReactNode;
}

export function I18nProvider({
  initialLocale,
  children,
}: I18nProviderProps): ReactElement {
  const router = useRouter();
  const [isSwitching, startTransition] = useTransition();
  const [locale, setOptimisticLocale] = useOptimistic<Locale, Locale>(
    initialLocale,
    (_current, nextLocale) => nextLocale,
  );

  useEffect(() => {
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
  }, [locale]);

  const value = useMemo<I18nContextValue>(() => {
    const t = getDictionary(locale);

    function setLocale(nextLocale: Locale): void {
      if (nextLocale === locale) {
        return;
      }

      startTransition(async () => {
        setOptimisticLocale(nextLocale);
        const result = await setLocaleAction(nextLocale);
        if (result.success) {
          router.refresh();
        }
      });
    }

    return { locale, t, isSwitching, setLocale };
  }, [locale, isSwitching, router, setOptimisticLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used within an I18nProvider.");
  }
  return context;
}
