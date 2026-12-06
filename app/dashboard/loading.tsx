export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-muted/30">
      <div className="h-16 border-b bg-background" />
      <div className="mx-auto flex max-w-[1600px]">
        <aside className="hidden w-60 shrink-0 border-r bg-background md:block" />
        <main className="w-full space-y-8 px-5 py-10 sm:px-8 lg:px-12">
          <div className="h-8 w-64 animate-pulse rounded bg-muted" />
          <div className="h-4 w-80 max-w-full animate-pulse rounded bg-muted" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-48 animate-pulse rounded-xl border bg-background"
              />
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
