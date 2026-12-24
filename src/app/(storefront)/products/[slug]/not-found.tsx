import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function ProductNotFound() {
  return (
    <div className="store-page snack-width flex max-w-3xl flex-col items-center justify-center text-center">
      <p className="text-xs font-black uppercase tracking-[0.2em] rounded-full bg-accent px-4 py-2 text-primary">404 · Missing crunch</p>
      <h1 className="snack-title mt-5">That flavour is not here.</h1>
      <p className="mt-4 text-muted-foreground">It may have sold out or left the current collection.</p>
      <Button className="mt-7" asChild><Link href="/products">See available flavours</Link></Button>
    </div>
  );
}
