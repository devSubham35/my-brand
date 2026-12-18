import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";

export function PhaseOnePreview() {
  return (
    <section id="top" className="diagonal-lime relative isolate scroll-mt-20 overflow-hidden bg-accent">
        <div className="absolute inset-0 brand-grid opacity-20" />
        <div className="absolute -right-20 -top-24 size-80 rounded-full border-[48px] border-primary/10 sm:size-[30rem]" />
        <div className="absolute -bottom-36 -left-28 size-96 rounded-full bg-primary/8 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-5 py-10 sm:px-8 sm:py-12 lg:grid-cols-[1.1fr_0.9fr] lg:px-12 lg:py-14">
          <div className="max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-background/65 px-4 py-2 text-xs font-extrabold uppercase tracking-[0.18em] text-primary backdrop-blur">
              <Sparkles className="size-3.5" />
              Meet BROS MAKHANA
            </div>

            <h1 className="font-display text-[clamp(3.4rem,12vw,6.5rem)] leading-[0.78] font-black tracking-[-0.085em] text-primary uppercase">
              Snack
              <span className="block text-background text-stroke">like a</span>
              <span className="block">bro.</span>
            </h1>

            <p className="mt-6 max-w-xl text-base leading-7 font-medium text-primary/75 sm:text-lg">
              A bold new makhana brand is getting ready for launch. Pudina comes
              first; verified pack details come before commercial sale.
            </p>

            <div className="mt-7 flex flex-wrap gap-4">
              <Button size="lg" asChild>
                <Link href="#flavours">
                  Explore flavours <ArrowUpRight className="size-5" />
                </Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link href="#benefits">Why makhana?</Link>
              </Button>
            </div>
          </div>

          <div className="relative mx-auto aspect-[4/3] w-full max-w-[29rem] rotate-2 overflow-hidden rounded-[3rem] border-8 border-background/65 shadow-[1.5rem_1.5rem_0_rgba(24,61,43,0.18)] lg:aspect-[5/6]">
            <Image
              src="/images/makhana-hero.webp"
              alt="Forest green makhana pouch with a bowl of mint-seasoned makhana"
              fill
              priority
              sizes="(max-width: 1024px) 90vw, 42vw"
              className="object-cover object-[67%_center]"
            />
            <div className="absolute inset-x-6 bottom-6 rounded-2xl bg-primary/92 p-5 text-background backdrop-blur sm:inset-x-8 sm:bottom-8">
              <p className="text-[0.65rem] font-black uppercase tracking-[0.2em] text-accent">The everyday crunch</p>
              <p className="mt-1 text-xl font-black tracking-[-0.035em]">Real makhana. Loud Indian flavour.</p>
            </div>
          </div>
        </div>

        <div className="relative border-y border-primary/15 bg-background/75 py-3 text-primary backdrop-blur">
          <div className="marquee flex min-w-max items-center gap-10 text-xs font-black tracking-[0.16em] uppercase">
            {Array.from({ length: 8 }, (_, index) => (
              <span key={index} className="flex items-center gap-10">
                BROS MAKHANA <span className="size-1.5 rounded-full bg-accent" />
                Pudina first <span className="size-1.5 rounded-full bg-accent" />
                Snack like a bro <span className="size-1.5 rounded-full bg-accent" />
              </span>
            ))}
          </div>
        </div>
    </section>
  );
}
