import { BadgeCheck, Boxes, MessageCircle } from "lucide-react";

const launchPrinciples = [
  { icon: BadgeCheck, title: "Verified first", copy: "Food and pack details go live only after owner verification." },
  { icon: Boxes, title: "Batch ready", copy: "Every commercial batch needs traceable packing and stock records." },
  { icon: MessageCircle, title: "Straight talking", copy: "Clear product, delivery and support information—without invented promises." },
];

export function TestimonialsSection() {
  return (
    <div data-scroll-group="no-fake-hype" className="bg-accent px-4 py-16 text-primary sm:px-8 sm:py-20 lg:px-12 lg:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-8 md:grid-cols-[0.8fr_1.2fr] md:items-end">
          <div><p data-scroll-reveal="copy" className="text-xs font-black uppercase tracking-[0.22em] text-primary/55">Built launch-ready</p><h2 data-scroll-reveal="heading" className="mt-3 font-display text-[clamp(3.25rem,10vw,5.75rem)] uppercase leading-[0.84] tracking-[-0.07em]">No fake hype.</h2></div>
          <p data-scroll-reveal="copy" className="max-w-xl text-base font-semibold leading-7 text-primary/65 md:justify-self-end">Straight answers, verified details and a product experience built with care from shelf to snack break.</p>
        </div>
        <div data-scroll-cards className="mt-10 grid gap-5 md:grid-cols-3">
          {launchPrinciples.map(({ icon: Icon, title, copy }, index) => (
            <article key={title} className="relative overflow-hidden rounded-[2rem] border border-primary/10 bg-background p-7 shadow-[0_10px_0_rgba(24,61,43,0.12)] transition hover:-translate-y-1 hover:shadow-[0_14px_0_rgba(24,61,43,0.14)]">
              <span className="grid size-12 place-items-center rounded-full bg-secondary"><Icon className="size-5 text-primary" /></span>
              <h3 className="mt-5 text-xl font-bold leading-8 tracking-[-0.025em]">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-primary/65">{copy}</p>
              <span className="absolute right-6 top-5 font-display text-4xl text-primary/[0.08]">0{index + 1}</span>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
