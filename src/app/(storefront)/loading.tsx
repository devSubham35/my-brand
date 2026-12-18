export default function StorefrontLoading() {
  return (
    <div className="min-h-[45vh] bg-background px-5 py-10 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl animate-pulse">
        <div className="h-4 w-32 rounded bg-muted" />
        <div className="mt-6 h-20 max-w-3xl rounded-2xl bg-muted" />
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => <div key={index} className="aspect-square rounded-[2rem] bg-muted" />)}
        </div>
      </div>
    </div>
  );
}
