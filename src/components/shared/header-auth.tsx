import type { ReactElement } from "react";
import Link from "next/link";
import { LayoutDashboard, LogIn } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/auth";

export async function HeaderAuth(): Promise<ReactElement> {
  const session = await getSession();

  if (session?.user) {
    return (
      <Button
        size="sm"
        render={<Link href="/dashboard" />}
        nativeButton={false}
      >
        <LayoutDashboard className="size-4" />
        <span>Dashboard</span>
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
      <span>Sign in</span>
    </Button>
  );
}
