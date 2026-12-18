import type { ReactNode } from "react";
import Link from "next/link";

import { BrandMark } from "@/components/brand/brand-mark";

export function CustomerAuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <section className="diagonal-lime relative isolate overflow-hidden bg-accent px-5 py-8 sm:px-8 sm:py-12">
      <div className="absolute inset-0 brand-grid opacity-15" />
      <div className="relative mx-auto grid max-w-5xl gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
        <div className="hidden lg:block">
          <BrandMark className="h-20" />
          <p className="mt-8 max-w-sm font-display text-6xl uppercase leading-[0.86] tracking-[-0.065em] text-primary">
            Your crunch. Your account.
          </p>
          <p className="mt-6 max-w-sm text-sm leading-7 text-primary/65">
            Browse freely. Sign in only when you are ready to checkout, pay or view your orders.
          </p>
        </div>
        <div className="rounded-[2rem] border border-primary/10 bg-background p-6 shadow-[0_28px_80px_rgba(24,61,43,0.2)] sm:p-10">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-primary/50">{eyebrow}</p>
          <h1 className="mt-3 text-4xl font-black tracking-[-0.05em] text-primary sm:text-5xl">{title}</h1>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">{description}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-7 border-t border-primary/10 pt-6 text-center text-sm text-muted-foreground">{footer}</div>
          <Link href="/" className="mt-5 block text-center text-xs font-bold text-primary/60 hover:text-primary">Back to store</Link>
        </div>
      </div>
    </section>
  );
}
