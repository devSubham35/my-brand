import { ArrowUpRight, FileText, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export const policies = [
  { href: "/shipping-policy", label: "Shipping", icon: Truck },
  { href: "/returns-refunds", label: "Returns & refunds", icon: RotateCcw },
  { href: "/privacy", label: "Privacy", icon: ShieldCheck },
  { href: "/terms", label: "Terms", icon: FileText },
] as const;

type PolicyPageProps = {
  path: (typeof policies)[number]["href"];
  title: ReactNode;
  intro: string;
  children?: ReactNode;
  sections: { title: string; body: ReactNode }[];
};

export function PolicyPage({ path, title, intro, children, sections }: PolicyPageProps) {
  return (
    <article className="store-page snack-width max-w-6xl">
      <nav aria-label="Store policies" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {policies.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={href === path ? "page" : undefined}
            className="flex items-center justify-center gap-2 rounded-full border border-primary/20 px-2 py-2.5 text-xs font-bold hover:bg-secondary aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground sm:px-5 sm:text-sm">
            <Icon className="size-4 shrink-0" aria-hidden="true" />{label}
          </Link>
        ))}
      </nav>
      <header className="my-8 sm:my-12">
        <h1 className="snack-title">{title}</h1>
        <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">{intro}</p>
      </header>
      {children}
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_18rem] lg:gap-16">
        <div className="divide-y divide-primary/20 border-y border-primary/20">
          {sections.map(({ title, body }) => (
            <section key={title} className="py-6">
              <h2 className="text-xl font-extrabold tracking-tight sm:text-2xl">{title}</h2>
              <div className="mt-2 leading-7 text-muted-foreground [&_a]:font-bold [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4">{body}</div>
            </section>
          ))}
        </div>
        <aside className="rounded-3xl bg-secondary p-6">
          <h2 className="text-xl font-black">Need help?</h2>
          <p className="my-3 text-sm leading-6">For questions about an order, include your order reference so we can find it.</p>
          <Link href="/contact" className="inline-flex items-center gap-2 font-extrabold hover:underline">Contact us <ArrowUpRight className="size-5" /></Link>
        </aside>
      </div>
    </article>
  );
}
