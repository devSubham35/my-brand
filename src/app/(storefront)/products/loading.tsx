export default function ProductsLoading() {
  return (
    <div className="store-page shelf snack-width">
      <div className="h-80 w-full motion-safe:animate-pulse rounded-2xl bg-secondary" />
      <div className="mt-8 snack-grid">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="overflow-hidden rounded-[1.5rem] border border-primary/10 bg-card">
            <div className="aspect-[5/4] motion-safe:animate-pulse bg-secondary" />
            <div className="space-y-3 p-4"><div className="h-6 w-2/3 motion-safe:animate-pulse rounded bg-secondary" /><div className="h-4 w-full motion-safe:animate-pulse rounded bg-secondary" /><div className="h-10 w-full motion-safe:animate-pulse rounded bg-secondary" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
