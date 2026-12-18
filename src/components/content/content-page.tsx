import type { ReactNode } from "react";

type ContentSection = {
  title: string;
  content: ReactNode;
};

export function OwnerInput({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block rounded-md border border-primary/20 bg-accent/30 px-2 py-0.5 font-bold text-primary">
      [OWNER INPUT REQUIRED: {children}]
    </span>
  );
}

export function ContentPage({
  eyebrow,
  title,
  intro,
  sections,
}: {
  eyebrow: string;
  title: string;
  intro: ReactNode;
  sections: ContentSection[];
}) {
  return (
    <article className="bg-background px-5 py-10 text-foreground sm:px-8 sm:py-14 lg:px-12">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-black uppercase tracking-[0.22em] text-primary/55">{eyebrow}</p>
        <h1 className="mt-4 font-display text-5xl uppercase leading-[0.9] tracking-[-0.06em] text-primary sm:text-7xl">
          {title}
        </h1>
        <div className="mt-7 max-w-3xl text-base leading-8 text-foreground/70">{intro}</div>
        <div className="mt-14 grid gap-6">
          {sections.map((section) => (
            <section key={section.title} className="rounded-[2rem] border border-primary/10 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-xl font-black tracking-[-0.03em] text-primary">{section.title}</h2>
              <div className="mt-4 space-y-4 text-sm leading-7 text-foreground/70">{section.content}</div>
            </section>
          ))}
        </div>
      </div>
    </article>
  );
}
