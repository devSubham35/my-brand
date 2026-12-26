"use client";

import { gsap } from "gsap";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { ProductImage } from "@/components/products/product-image";

type Slide = { slug: string; src: string; name: string };

const garnishes = new Map([
  ["tangy-tomato", ["tomato", "wedge", "spiced"]],
  ["classic-salted", ["salt", "salt", "puff"]],
  ["pudina-masala", ["mint", "mint", "puff"]],
  ["cheese-bomb", ["cheese", "cube", "puff"]],
  ["peri-peri", ["chilli", "chilli", "spiced"]],
]);

export function FlavourShowcase({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const active = slides[index] ?? slides[0];
  const [primary, secondary, puff] = garnishes.get(active?.slug) ?? ["puff", "puff", "puff"];
  const direction = useRef(0);
  const pack = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!pack.current) return;
    const media = gsap.matchMedia(pack.current);
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const intro = gsap.timeline({ defaults: { ease: "power3.out" } });
      if (direction.current) intro
        .from("[data-pack]", { rotation: 16 * direction.current, xPercent: 9 * direction.current, scale: .78, opacity: .25, duration: .6 })
        .from("[data-flavour-name]", { y: 6, opacity: .4, duration: .35 }, .08);
      intro.from(".snack-ingredient", {
        xPercent: (i) => i % 2 ? -115 : 115,
        yPercent: (i) => i < 2 ? 70 : -65,
        rotation: (i) => i % 2 ? -38 : 38,
        scale: .35, opacity: 0, stagger: .055, duration: .72, ease: "back.out(1.4)",
      }, direction.current ? .06 : .22);
      gsap.to(".snack-ingredient", {
        y: (i) => i % 2 ? 8 : -10,
        rotation: (i) => i % 2 ? "+=9" : "-=8",
        duration: 2.4, ease: "sine.inOut", repeat: -1, yoyo: true,
        stagger: .18, delay: 1,
      });
    });
    return () => media.revert();
  }, [active]);

  function change(step: number) {
    direction.current = step;
    setIndex((current) => (current + step + slides.length) % slides.length);
  }

  return (
    <div ref={pack} className="snack-showcase" data-product={active?.slug} role="group" aria-label="Featured flavours">
      <div className="snack-stage">
        <div className="snack-orbit" aria-hidden="true" />
        <div className="snack-ingredients" aria-hidden="true">
          {[primary, puff, "puff", secondary, puff, "puff"].map((item, slot) => (
            <span key={slot} className="snack-ingredient" data-item={item} />
          ))}
        </div>
        <div className="snack-float">
          {active ? (
            <Link data-pack key={active.slug} href={`/products/${active.slug}`}>
              <ProductImage src={active.src} alt={`Explore ${active.name}`} fill
                sizes="(max-width: 760px) min(83vw, 384px), min(45vw, 640px)"
                preload={index === 0} fetchPriority="high" />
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
