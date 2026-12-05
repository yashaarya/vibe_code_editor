"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const authErrorMessages: Record<string, string> = {
  AccessDenied: "Access was denied. Please try another account or provider.",
  OAuthAccountNotLinked:
    "This email is already associated with another sign-in method. Sign in with that provider first.",
  OAuthCallback: "The provider could not complete sign-in. Please try again.",
  OAuthSignin: "Sign-in could not be started. Please try again.",
};

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="size-5">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
        transform="translate(0 5)"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.74 7.18l7.65 5.94c4.46-4.12 7.13-10.2 7.13-17.59Z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.98-6.19Z"
        transform="translate(0 5)"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.9-5.86l-7.65-5.94c-2.13 1.43-4.86 2.28-8.25 2.28-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
      />
    </svg>
  );
}

export default function SignInForm({
  callbackUrl,
  error,
}: {
  callbackUrl: string;
  error?: string;
}) {
  const [pendingProvider, setPendingProvider] = useState<string>();
  const [requestError, setRequestError] = useState<string>();
  const initialError = error
    ? authErrorMessages[error] ??
      "Sign-in failed. Please try again or choose another provider."
    : undefined;

  async function handleSignIn(provider: "google" | "github") {
    setPendingProvider(provider);
    setRequestError(undefined);

    try {
      await signIn(provider, { redirectTo: callbackUrl });
    } catch {
      setRequestError(
        "Sign-in could not be completed. Please try again in a moment.",
      );
      setPendingProvider(undefined);
    }
  }

  const displayedError = requestError ?? initialError;

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="text-center">
        <CardTitle className="text-xl">Welcome to Vibe Code Editor</CardTitle>
        <CardDescription>
          Sign in to continue to your workspace.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {displayedError && (
          <p
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {displayedError}
          </p>
        )}
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full"
          disabled={!!pendingProvider}
          onClick={() => handleSignIn("google")}
        >
          <GoogleMark />
          {pendingProvider === "google" ? "Connecting..." : "Continue with Google"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full"
          disabled={!!pendingProvider}
          onClick={() => handleSignIn("github")}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-5 fill-current"
          >
            <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.67-3.76-1.32-3.76-1.32-.5-1.29-1.23-1.63-1.23-1.63-1.01-.7.08-.69.08-.69 1.12.08 1.71 1.15 1.71 1.15 1 .1.75 2.12 3.69 1.5.1-.73.39-1.22.7-1.5-2.48-.28-5.09-1.24-5.09-5.53 0-1.22.44-2.21 1.15-2.99-.12-.28-.5-1.42.11-2.95 0 0 .94-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.11-1.44 3.05-1.14 3.05-1.14.61 1.53.23 2.67.11 2.95.72.78 1.15 1.77 1.15 2.99 0 4.3-2.62 5.25-5.11 5.52.4.35.75 1.02.75 2.06v3.05c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
          </svg>
          {pendingProvider === "github" ? "Connecting..." : "Continue with GitHub"}
        </Button>
        <p className="pt-1 text-center text-xs text-muted-foreground">
          By continuing, you agree to use your provider account to authenticate.
        </p>
      </CardContent>
    </Card>
  );
}
