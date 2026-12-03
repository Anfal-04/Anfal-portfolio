"use client";

import { useEffect } from "react";
import { RefreshCcw, ShieldAlert } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error boundary:", error);
  }, [error]);

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="glass-panel max-w-md w-full rounded-3xl p-8 text-center space-y-5">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
          <ShieldAlert className="h-6 w-6" />
        </span>
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold">
            Unexpected Runtime Error
          </h1>
          <p className="text-sm text-muted-foreground">
            Something interrupted this page. Your database state remains safe.
          </p>
        </div>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <RefreshCcw className="h-4 w-4" />
          Retry View
        </button>
      </div>
    </div>
  );
}
