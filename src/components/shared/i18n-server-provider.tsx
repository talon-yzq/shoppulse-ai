import type { ReactElement, ReactNode } from "react";

import { I18nProvider } from "@/components/shared/i18n-provider";
import { getServerLocale } from "@/lib/i18n/server";

interface I18nServerProviderProps {
  children: ReactNode;
}

export async function I18nServerProvider({
  children,
}: I18nServerProviderProps): Promise<ReactElement> {
  const locale = await getServerLocale();

  return <I18nProvider initialLocale={locale}>{children}</I18nProvider>;
}
