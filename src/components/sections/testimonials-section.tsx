import { BadgeCheck, Boxes, MessageCircle } from "lucide-react";

const launchPrinciples = [
  { icon: BadgeCheck, title: "Verified first", copy: "Food and pack details go live only after owner verification." },
  { icon: Boxes, title: "Batch ready", copy: "Every commercial batch needs traceable packing and stock records." },
  { icon: MessageCircle, title: "Straight talking", copy: "Clear product, delivery and support information—without invented promises." },
];

export function TestimonialsSection() {
  return (
    <section className="bg-accent px-5 py-14 text-primary sm:px-8 sm:py-16 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <p className="text-xs font-black uppercase tracking-[0.22em] text-primary/55">Built launch-ready</p>
        <h2 className="mt-3 font-display text-5xl uppercase leading-[0.9] tracking-[-0.06em] sm:text-7xl">No fake hype.</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {launchPrinciples.map(({ icon: Icon, title, copy }) => (
            <article key={title} className="rounded-[2rem] bg-background p-7 shadow-[0_10px_0_rgba(24,61,43,0.12)]">
              <Icon className="size-7 text-primary" />
              <h3 className="mt-5 text-xl font-bold leading-8 tracking-[-0.025em]">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-primary/65">{copy}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
