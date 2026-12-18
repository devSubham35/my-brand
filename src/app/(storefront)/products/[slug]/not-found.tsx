import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function ProductNotFound() {
  return (
    <div className="flex min-h-[45vh] flex-col items-center justify-center px-5 text-center">
      <p className="text-xs font-black uppercase tracking-[0.2em] text-primary/55">404 · Missing crunch</p>
      <h1 className="mt-4 font-display text-6xl uppercase tracking-[-0.06em] text-primary">That flavour is not here.</h1>
      <p className="mt-4 text-muted-foreground">It may have sold out or left the current collection.</p>
      <Button className="mt-7" asChild><Link href="/products">See available flavours</Link></Button>
    </div>
  );
}
