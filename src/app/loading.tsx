export default function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="h-12 w-12 rounded-full border-2 border-purple-500/30 border-t-cyan-400 animate-spin" />
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Initializing Neural Interface...
        </p>
      </div>
    </div>
  );
}
