"use client";

import type { ReactElement } from "react";
import { Loader2 } from "lucide-react";
import { useFormStatus } from "react-dom";

import { signInWithOAuthAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";

interface OAuthLoginButtonsProps {
  githubEnabled: boolean;
  googleEnabled: boolean;
  callbackUrl?: string;
}

interface ProviderSubmitButtonProps {
  label: string;
  variant: "default" | "outline";
  icon: ReactElement;
}

function ProviderSubmitButton({
  label,
  variant,
  icon,
}: ProviderSubmitButtonProps): ReactElement {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant={variant}
      size="lg"
      className="w-full"
      disabled={pending}
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : icon}
      <span>{pending ? "Redirecting..." : label}</span>
    </Button>
  );
}

function GitHubIcon(): ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-4 fill-current"
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

function GoogleIcon(): ReactElement {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.29A7.2 7.2 0 0 1 4.92 12c0-.79.14-1.56.37-2.29v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l4 3.1c.94-2.84 3.59-4.94 6.71-4.94Z"
      />
    </svg>
  );
}

export function OAuthLoginButtons({
  githubEnabled,
  googleEnabled,
  callbackUrl,
}: OAuthLoginButtonsProps): ReactElement {
  const signInGitHub = signInWithOAuthAction.bind(null, "github", callbackUrl);
  const signInGoogle = signInWithOAuthAction.bind(null, "google", callbackUrl);

  if (!githubEnabled && !googleEnabled) {
    return (
      <div className="rounded-lg border border-border bg-muted/60 p-4 text-sm text-muted-foreground">
        No OAuth providers are configured yet. Add{" "}
        <code className="font-mono text-foreground">AUTH_GITHUB_ID</code> and{" "}
        <code className="font-mono text-foreground">AUTH_GITHUB_SECRET</code> in{" "}
        <code className="font-mono text-foreground">.env.local</code> to enable
        sign-in.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {githubEnabled ? (
        <form action={signInGitHub}>
          <ProviderSubmitButton
            label="Continue with GitHub"
            variant="default"
            icon={<GitHubIcon />}
          />
        </form>
      ) : null}

      {googleEnabled ? (
        <form action={signInGoogle}>
          <ProviderSubmitButton
            label="Continue with Google"
            variant={githubEnabled ? "outline" : "default"}
            icon={<GoogleIcon />}
          />
        </form>
      ) : null}
    </div>
  );
}
