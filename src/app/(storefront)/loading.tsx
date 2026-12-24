export default function StorefrontLoading() {
  return (
    <div className="store-page snack-width">
      <div className="mx-auto max-w-7xl motion-safe:animate-pulse">
        <div className="h-4 w-32 rounded bg-secondary" />
        <div className="mt-6 h-20 max-w-3xl rounded-2xl bg-secondary" />
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => <div key={index} className="aspect-square rounded-[2rem] bg-secondary" />)}
        </div>
      </div>
    </div>
  );
}
