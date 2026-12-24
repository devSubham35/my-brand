"use client";

import { gsap } from "gsap";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";

type Slide = { slug: string; src: string; name: string; tone: string };

export function FlavourShowcase({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const active = slides[index] ?? slides[0];
  const direction = useRef(0);
  const pack = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!direction.current || !pack.current) return;
    const media = gsap.matchMedia(pack.current);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.timeline({ defaults: { ease: "power3.out" } })
        .from("[data-pack]", { rotation: 16 * direction.current, xPercent: 9 * direction.current, scale: .78, opacity: .25, duration: .6 })
        .from("[data-flavour-name]", { y: 6, opacity: .4, duration: .35 }, .08);
    });
    return () => media.revert();
  }, [active]);

  function change(step: number) {
    direction.current = step;
    setIndex((current) => (current + step + slides.length) % slides.length);
  }

  return (
    <div ref={pack} className="snack-showcase" data-tone={active?.tone} role="group" aria-label="Featured flavours">
      <div className="snack-stage">
        <div className="snack-orbit" aria-hidden="true" />
        <div className="snack-float">
          {active ? (
            <Link data-pack key={active.slug} href={`/products/${active.slug}`}>
              <Image src={active.src} alt={`Explore ${active.name}`} fill unoptimized preload={index === 0} />
            </Link>
          ) : (
            <Image className="snack-fallback" src="/images/bros-bowl.webp" alt="Seasoned roasted makhana" fill sizes="(max-width: 760px) 90vw, 45vw" />
          )}
        </div>
      </div>
      {active && (
        <div className="snack-switch">
          {slides.length > 1 && <button type="button" aria-label="Previous flavour" onClick={() => change(-1)}><ArrowLeft /></button>}
          <span data-flavour-name role="status">{active.name}</span>
          {slides.length > 1 && <button type="button" aria-label="Next flavour" onClick={() => change(1)}><ArrowRight /></button>}
        </div>
      )}
    </div>
  );
}
