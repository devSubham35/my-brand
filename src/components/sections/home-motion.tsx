"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { type ReactNode, useLayoutEffect, useRef } from "react";

gsap.registerPlugin(ScrollTrigger);

export function HomeMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const home = root.current;
    if (!home) return;

    const media = gsap.matchMedia(home);
    media.add("(min-width: 900px) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({
        lerp: .12,
        prevent: () => document.body.hasAttribute("data-scroll-locked"),
      });
      const tick = (time: number) => lenis.raf(time * 1000);
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      const hero = home.querySelector<HTMLElement>(".snack-hero");
      const pack = home.querySelector<HTMLElement>(".snack-float");
      const tilt = pack && gsap.quickTo(pack, "rotation", { duration: .55, ease: "power2.out" });
      const follow = (event: PointerEvent) => {
        if (event.pointerType === "mouse") tilt?.((event.clientX / window.innerWidth - .5) * 10);
      };
      const reset = () => tilt?.(0);
      hero?.addEventListener("pointermove", follow);
      hero?.addEventListener("pointerleave", reset);
      return () => {
        hero?.removeEventListener("pointermove", follow);
        hero?.removeEventListener("pointerleave", reset);
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    });

    media.add({
      motion: "(prefers-reduced-motion: no-preference)",
      desktop: "(min-width: 900px)",
    }, ({ conditions }) => {
      if (!conditions?.motion) return;
      const desktop = conditions.desktop;
      const defaults = { duration: .72, ease: "power3.out" };
      const reveal = (trigger: Element | string) => gsap.timeline({
        defaults,
        scrollTrigger: { trigger, start: "top 91%", once: true, fastScrollEnd: true },
      });

      if (window.scrollY < 60 && !window.location.hash) {
        gsap.timeline({ defaults })
          .addLabel("open")
          .from("[data-line]", { yPercent: 103, stagger: .12, duration: .82 }, "open")
          .from(".snack-orbit", { scale: .5, rotation: -30, duration: .95 }, "open")
          .from(".snack-float", { scale: .68, y: 40, duration: 1, ease: "back.out(1.28)" }, "open+=0.06")
          .from(".snack-rays", { scale: 0, ease: "back.out(2)" }, "open+=0.48")
          .from("[data-intro], .snack-switch", { opacity: .2, y: 16, stagger: .07 }, "open+=0.25");
      }

      gsap.to(".snack-band-track", {
        xPercent: -12, ease: "none",
        scrollTrigger: { trigger: ".snack-band", start: "top bottom", end: "bottom top", scrub: .6 },
      });
      if (desktop) {
        gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: "#top", start: "top top", end: "bottom top", scrub: .5 },
        })
          .to(".snack-stage", { yPercent: 12, rotation: 9 }, 0)
          .to(".snack-ingredients", { yPercent: -8, rotation: -6 }, 0)
          .to(".snack-copy", { yPercent: -9 }, 0);

      }

      reveal("#flavours").from(".snack-heading", { opacity: .35, y: 30 });
      const cards = home.querySelectorAll("[data-flavour]");
      if (cards.length && desktop) {
        reveal(cards[0]).from(cards, {
          opacity: .3, y: 62, rotation: (i) => (i - 1) * 4, stagger: .13,
        });
        gsap.fromTo("[data-gallery-link]", { scale: 1.06, yPercent: -2.5 }, {
          scale: 1.06, yPercent: 2.5, ease: "none",
          scrollTrigger: { trigger: ".snack-grid", start: "top bottom", end: "bottom top", scrub: .5 },
        });
      } else {
        cards.forEach((card) => reveal(card).from(card, { opacity: .55, y: 20 }));
      }

      reveal("#benefits")
        .from(".snack-benefits-copy h2", { y: 32, opacity: .45 })
        .from(".snack-list article", { x: -24, opacity: .3, stagger: .12 }, "<0.18");
      if (desktop) {
        gsap.fromTo(".snack-bowl img", { scale: 1.16, yPercent: -6 }, {
          scale: 1.16, yPercent: 6, ease: "none",
          scrollTrigger: { trigger: "#benefits", start: "top bottom", end: "bottom top", scrub: .6 },
        });
      }

      reveal("#story")
        .fromTo(".snack-story-image", { clipPath: "inset(12% 8% 12% 8% round 50%)" },
          { clipPath: "inset(0% 0% 0% 0% round 6%)", duration: 1.15 })
        .from(".snack-story-image img", { scale: 1.18, duration: 1.2 }, "<")
        .from(".snack-story-copy > *", { x: desktop ? 42 : 0, opacity: .45, stagger: .08 }, "<0.1");
      reveal(".snack-promises")
        .from(".snack-promises h2", { scale: .88, transformOrigin: "left", opacity: .5 })
        .from(".snack-promises article", { y: 24, opacity: .4, stagger: .12 }, "<0.2");

      const footer = document.querySelector("[data-footer-links]");
      if (footer) reveal(footer).from(footer.children, { opacity: .55, y: 15, stagger: .07 });
    });

    return () => media.revert();
  }, []);

  return <div ref={root} className="snack-home">{children}</div>;
}
