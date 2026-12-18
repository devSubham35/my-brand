import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";

export function PhaseOnePreview() {
  return (
    <section id="top" className="diagonal-lime relative isolate scroll-mt-24 overflow-hidden bg-accent">
        <div className="absolute inset-0 brand-grid opacity-[0.14]" />
        <div className="absolute -right-40 -top-44 size-[32rem] rounded-full border-[5rem] border-primary/[0.07] lg:size-[42rem]" />
        <div className="absolute -bottom-44 -left-40 size-[34rem] rounded-full bg-primary/[0.07] blur-3xl" />

        <div className="relative mx-auto grid min-h-[calc(100svh-4.75rem)] max-w-7xl items-center gap-10 px-4 py-10 sm:px-8 sm:py-14 lg:min-h-[42rem] lg:grid-cols-[1.03fr_0.97fr] lg:px-12 lg:py-16">
          <div className="relative z-10 max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-background/70 px-4 py-2 text-[0.68rem] font-extrabold uppercase tracking-[0.18em] text-primary backdrop-blur">
              <Sparkles className="size-3.5" />
              Modern Indian snacking
            </div>

            <h1 className="font-display text-[clamp(3.65rem,15vw,7.2rem)] leading-[0.76] font-black tracking-[-0.085em] text-primary uppercase sm:text-[clamp(5.2rem,11vw,7.2rem)]">
              Snack like{" "}
              <span className="block text-background text-stroke">a bro.</span>
            </h1>

            <p className="mt-7 max-w-xl text-base font-semibold leading-7 text-primary/75 sm:text-lg sm:leading-8">
              A bold new makhana brand is getting ready for launch. Pudina comes
              first; verified pack details come before commercial sale.
            </p>

            <div className="mt-8 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap">
              <Button size="lg" className="w-full min-[420px]:w-auto" asChild>
                <Link href="#flavours">
                  Explore Flavours <ArrowDownRight className="size-5" />
                </Link>
              </Button>
              <Button variant="outline" size="lg" className="w-full border-primary/25 bg-background/20 text-primary hover:bg-background/40 min-[420px]:w-auto" asChild>
                <Link href="#benefits">Why Makhana?</Link>
              </Button>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[34rem] px-2 pb-5 sm:px-6 lg:px-0">
            <div aria-hidden="true" className="absolute -right-2 top-8 h-[88%] w-[88%] rotate-6 rounded-[2.5rem] border-2 border-primary/15 bg-secondary sm:right-2" />
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2.25rem] border-[0.45rem] border-background/80 bg-secondary shadow-[1.25rem_1.25rem_0_rgba(24,61,43,0.16)] sm:aspect-[5/4] sm:rounded-[3rem] lg:aspect-[4/5]">
              <Image
                src="/images/makhana-hero.webp"
                alt="Forest green makhana pouch with a bowl of mint-seasoned makhana"
                fill
                priority
                sizes="(max-width: 640px) 94vw, (max-width: 1024px) 80vw, 42vw"
                className="object-cover object-[67%_center]"
              />
              <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/10 bg-primary/94 p-4 text-background backdrop-blur sm:inset-x-7 sm:bottom-7 sm:p-5">
                <p className="text-[0.62rem] font-black uppercase tracking-[0.2em] text-accent">The everyday crunch</p>
                <p className="mt-1 text-lg font-black tracking-[-0.035em] sm:text-xl">Real makhana. Loud Indian flavour.</p>
              </div>
            </div>
            <span className="absolute -left-1 top-5 -rotate-6 rounded-full border-2 border-primary bg-background px-4 py-2 text-[0.65rem] font-black uppercase tracking-[0.14em] text-primary shadow-md sm:left-0 sm:top-10">Pudina comes first</span>
          </div>
        </div>

        <div className="relative overflow-hidden border-y border-primary/15 bg-background/85 py-3.5 text-primary backdrop-blur">
          <p className="sr-only">BROS MAKHANA. Pudina first. Snack like a bro.</p>
          <div aria-hidden="true" className="marquee flex min-w-max items-center gap-10 text-xs font-black tracking-[0.16em] uppercase">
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
