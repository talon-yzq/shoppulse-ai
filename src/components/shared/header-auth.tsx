import type { ReactElement } from "react";
import Link from "next/link";
import { LayoutDashboard, LogIn } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/auth";
import { getServerI18n } from "@/lib/i18n/server";

export async function HeaderAuth(): Promise<ReactElement> {
  const [session, { t }] = await Promise.all([getSession(), getServerI18n()]);

  if (session?.user) {
    return (
      <Button
        size="sm"
        render={<Link href="/dashboard" />}
        nativeButton={false}
      >
        <LayoutDashboard className="size-4" />
        <span>{t.nav.dashboard}</span>
      </Button>
    );
  }

  return (
    <Button
      size="sm"
      variant="outline"
      render={<Link href="/login" />}
      nativeButton={false}
    >
      <LogIn className="size-4" />
      <span>{t.nav.signIn}</span>
    </Button>
  );
}
