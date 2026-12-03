import Link from "next/link";
import { ArrowLeft, BrainCircuit } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-neural-gradient">
      <div className="glass-panel max-w-md w-full rounded-3xl p-8 text-center space-y-5">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/15 text-purple-400">
          <BrainCircuit className="h-6 w-6" />
        </span>
        <div className="space-y-2">
          <p className="font-mono text-xs uppercase tracking-widest text-cyan-400">
            404 // SIGNAL NOT FOUND
          </p>
          <h1 className="font-display text-3xl font-bold">Page Not Found</h1>
          <p className="text-sm text-muted-foreground">
            The requested project, article, or route does not exist in this
            portfolio.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Return Home
        </Link>
      </div>
    </div>
  );
}
