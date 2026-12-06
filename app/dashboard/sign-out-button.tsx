"use client";

import { Button } from "@/components/ui/button";
import { signOut } from "next-auth/react";
import { useState } from "react";

export default function SignOutButton() {
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSignOut() {
    setPending(true);
    setError(false);

    try {
      await signOut({ redirectTo: "/" });
    } catch {
      setError(true);
      setPending(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleSignOut}
        disabled={pending}
      >
        {pending ? "Signing out..." : "Sign out"}
      </Button>
      {error && (
        <p role="alert" className="max-w-40 text-xs text-destructive">
          Sign-out failed. Please try again.
        </p>
      )}
    </div>
  );
}
