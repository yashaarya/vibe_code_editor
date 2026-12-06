export default function PlaygroundLoading() {
  return (
    <main className="flex h-screen flex-col bg-background">
      <div className="flex h-14 shrink-0 items-center gap-4 border-b px-4">
        <div className="h-8 w-28 animate-pulse rounded bg-muted" />
        <div className="h-4 w-36 animate-pulse rounded bg-muted" />
      </div>
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-56 shrink-0 border-r p-4 md:block">
          <div className="h-4 w-24 animate-pulse rounded bg-muted" />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="h-10 shrink-0 border-b" />
          <div className="flex flex-1 items-center justify-center">
            <div className="h-24 w-64 animate-pulse rounded-xl bg-muted" />
          </div>
        </div>
      </div>
    </main>
  );
}
