"use client";

import { RetryButton } from "@/components/ui/retry-button";

export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <div className="grid min-h-[45vh] place-items-center"><div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-sm"><p className="text-xs font-black uppercase tracking-wider text-red-700">Admin page unavailable</p><h1 className="mt-3 text-2xl font-black text-primary">The data could not be loaded.</h1><p className="mt-2 text-sm text-muted-foreground">No changes were made. Retry the request or return later.</p><RetryButton className="mt-6" reset={reset} /></div></div>;
}
