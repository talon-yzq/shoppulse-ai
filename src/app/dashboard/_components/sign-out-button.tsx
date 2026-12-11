"use client";

import type { ReactElement } from "react";
import { Loader2, LogOut } from "lucide-react";
import { useFormStatus } from "react-dom";

import { signOutAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";

function SignOutSubmitButton(): ReactElement {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" variant="outline" size="sm" disabled={pending}>
      {pending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <LogOut className="size-4" />
      )}
      <span>{pending ? "Signing out..." : "Sign out"}</span>
    </Button>
  );
}

export function SignOutButton(): ReactElement {
  return (
    <form action={signOutAction}>
      <SignOutSubmitButton />
    </form>
  );
}
