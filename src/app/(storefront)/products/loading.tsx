export default function ProductsLoading() {
  return (
    <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-12">
      <div className="h-16 w-2/3 animate-pulse rounded-2xl bg-muted" />
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="overflow-hidden rounded-[1.5rem] border border-primary/10 bg-card">
            <div className="aspect-[5/4] animate-pulse bg-muted" />
            <div className="space-y-3 p-4"><div className="h-6 w-2/3 animate-pulse rounded bg-muted" /><div className="h-4 w-full animate-pulse rounded bg-muted" /><div className="h-10 w-full animate-pulse rounded bg-muted" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
