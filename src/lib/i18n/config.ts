export const SUPPORTED_LOCALES = ["en", "zh"] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_COOKIE_NAME = "shoppulse-locale";

export function isValidLocale(value: string | undefined): value is Locale {
  return value === "en" || value === "zh";
}

export function detectLocaleFromAcceptLanguage(
  acceptLanguage: string | null,
): Locale {
  if (!acceptLanguage) {
    return DEFAULT_LOCALE;
  }

  const lower = acceptLanguage.toLowerCase();
  const zhIndex = lower.indexOf("zh");
  const enIndex = lower.indexOf("en");

  if (zhIndex !== -1 && (enIndex === -1 || zhIndex < enIndex)) {
    return "zh";
  }

  return DEFAULT_LOCALE;
}
