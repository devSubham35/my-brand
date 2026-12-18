import { Heart, Leaf, ShieldCheck, Sparkles } from "lucide-react";

const benefits = [
  { icon: Leaf, title: "Makhana first", copy: "A familiar Indian snack at the centre of every pack." },
  { icon: ShieldCheck, title: "Verified details", copy: "Ingredients and nutrition are published only after review." },
  { icon: Sparkles, title: "Bold identity", copy: "A bright, confident brand made for modern snack shelves." },
];

export function BrandSections() {
  return (
    <>
      <section id="benefits" className="scroll-mt-20 bg-primary px-5 py-14 text-primary-foreground sm:px-8 sm:py-16 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-accent">Why makhana?</p>
          <div className="mt-4 grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
            <h2 className="font-display text-5xl leading-[0.9] uppercase tracking-[-0.06em] sm:text-7xl">
              Familiar crunch. New snack energy.
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {benefits.map(({ icon: Icon, title, copy }) => (
                <article key={title} className="rounded-3xl border border-primary-foreground/15 bg-primary-foreground/5 p-6">
                  <Icon className="size-7 text-accent" />
                  <h3 className="mt-5 text-lg font-black">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-primary-foreground/60">{copy}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="story" className="scroll-mt-20 bg-secondary px-5 py-14 text-primary sm:px-8 sm:py-16 lg:px-12">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-2 lg:items-center">
          <div className="relative min-h-72 overflow-hidden rounded-[3rem] bg-accent brand-grid">
            <div className="absolute inset-12 rotate-[-7deg] rounded-[3rem] bg-primary shadow-[18px_18px_0_#f7f7ef]" />
            <Heart className="absolute left-1/2 top-1/2 size-24 -translate-x-1/2 -translate-y-1/2 text-accent" fill="currentColor" />
          </div>
          <div>
            <p className="text-xs font-black uppercase tracking-[0.22em] text-primary/55">Our story</p>
            <h2 className="mt-4 font-display text-5xl leading-[0.9] uppercase tracking-[-0.06em] sm:text-7xl">
              BROS MAKHANA. Built to bring the energy.
            </h2>
            <p className="mt-5 max-w-xl text-base leading-7 text-primary/70">
              We are building a modern Indian snack brand with a bold point of view. Pudina Makhana is our first planned product, and every ingredient, nutrition and pack detail will be verified before commercial sale.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
