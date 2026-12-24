"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { useLayoutEffect, useRef, type ReactNode } from "react";

import styles from "./landing-scroll-experience.module.css";

gsap.registerPlugin(ScrollTrigger);

const backdropColors = ["--accent", "--background", "--primary", "--secondary", "--accent", "--foreground"];
type Chapter = { element: HTMLElement; start: number; read: number; scrollStart: number; end: number; overflow: number };

/** One native scroll range, one hero stage and one reversible story timeline. */
export function LandingScrollExperience({ hero, children }: { hero: ReactNode; children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    const viewport = viewportRef.current;
    if (!root || !viewport) return;

    const context = gsap.context(() => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        root.classList.add(styles.enhanced);
        const groups = Array.from(viewport.querySelectorAll<HTMLElement>("[data-scroll-group]"));
        const backdrops = Array.from(root.querySelectorAll<HTMLElement>("[data-stage-backdrop]"));
        const ingredients = Array.from(root.querySelectorAll<HTMLElement>("[data-stage-ingredient]"));
        const header = document.querySelector("header");
        const master = gsap.timeline({ paused: true });
        let motionContext: gsap.Context | undefined;
        let chapters: Chapter[] = [];
        let travel = 1;
        let refreshFrame = 0;
        let disposed = false;
        let observedSize = "";

        const buildTimeline = () => {
          master.clear();
          motionContext?.revert();
          root.style.setProperty("--stage-top", `${header?.getBoundingClientRect().height ?? 0}px`);
          const height = viewport.clientHeight;
          const compact = viewport.clientWidth < 768;
          const transition = height * (compact ? 0.95 : 1.1);
          let cursor = 0;
          chapters = groups.map((element, index) => {
            const hold = height * (index === 0 ? 0.48 : 0.4);
            // The chapter's auto-height includes its real content. scrollHeight
            // also counts the original decorative circles outside its bounds.
            const overflow = Math.max(0, element.offsetHeight - height);
            const start = cursor;
            const read = start + (index === 0 ? 0 : transition);
            const end = read + hold + overflow;
            cursor = end;
            return { element, start, read, scrollStart: read + hold * 0.5, end, overflow };
          });
          travel = Math.max(1, cursor);
          root.style.height = `${height + travel}px`;

          // All geometry is measured on refresh. Scroll only renders transforms
          // and opacity; React and the original commerce components stay idle.
          motionContext = gsap.context(() => {
            // Containers only reserve layout and accommodate tall mobile content.
            // Each visible object owns its entrance, drift and exit on the master.
            gsap.set(groups, { opacity: 0, y: 0, pointerEvents: "none" });
            gsap.set(groups[0], { opacity: 1, y: 0, pointerEvents: "auto" });
            chapters.forEach(({ element, start, read, scrollStart, end, overflow }, index) => {
              master.addLabel(element.dataset.scrollGroup!, read);
              if (index > 0) {
                master.set(element, { opacity: 1 }, start);
                master.set(element, { pointerEvents: "auto" }, read);
                master.fromTo(backdrops[index], { opacity: 0 }, {
                  opacity: 1, duration: transition * 0.55, ease: "power1.inOut",
                }, start);
              }

              const objects = Array.from(element.querySelectorAll<HTMLElement>(
                '[data-scroll-reveal], [data-scroll-cards] > article',
              ));
              const counts: Record<string, number> = {};
              objects.forEach((object) => {
                const kind = object.dataset.scrollReveal ?? "card";
                const order = counts[kind] ?? 0;
                counts[kind] = order + 1;
                const image = kind === "image";
                const card = kind === "card";
                const heading = kind === "heading";
                const eyebrow = kind === "copy" && object.classList.contains("uppercase");
                const direction = index % 2 ? -1 : 1;
                const stagger = Math.min(order * (card ? 0.1 : 0.045), 0.25);
                const delay = (eyebrow ? 0 : heading ? 0.045 : image ? 0.08 : card ? 0.16 : 0.12) + stagger;
                const entry = start + transition * delay;
                const distance = height * (image ? 0.5 : card ? 0.9 : kind === "button" ? 0.8 : 0.7);
                const sideways = compact ? 0 : (image ? 52 : card ? (order - 1) * 22 : 0);
                const drift = index === groups.length - 1 ? 0
                  : index === 0 && heading ? -(order === 0 ? 48 : 24)
                  : -(heading ? 26 : image ? 12 : card ? 8 + order * 5 : 18);
                const localBottom = object.getBoundingClientRect().bottom - element.getBoundingClientRect().top;
                const restingOpacity = Number.parseFloat(getComputedStyle(object).opacity);
                // A shared minimum travel preserves the spacing between stacked
                // cards; aiming every card at the same top edge makes them collide.
                const exitDistance = Math.max(height * 1.15, localBottom - overflow + 80);

                if (index > 0) {
                  master.fromTo(object, {
                    y: distance, x: sideways * direction,
                    scale: image ? 0.88 : card ? 0.96 : 1,
                    rotation: image && !compact ? direction * 4 : 0,
                  }, {
                    y: 0, x: 0, scale: 1, rotation: 0,
                    duration: read - entry, ease: "power1.out",
                  }, entry);
                  // Fade only at the edge of the path; movement does the reveal.
                  master.fromTo(object, { opacity: 0 }, {
                    opacity: restingOpacity, duration: transition * 0.2, ease: "none",
                  }, entry);
                  // Animate the stable gallery link, leaving the image switcher
                  // and its existing hover transform free to work independently.
                  const gallery = card && element.dataset.scrollGroup === "flavours"
                    ? object.querySelector(":scope > div:first-child > a") : null;
                  if (gallery) master.fromTo(gallery, { scale: 1.12 }, {
                    scale: 1, duration: read - entry, ease: "power1.out",
                  }, entry);
                }

                // Keep objects travelling while their neighbours arrive. Motion
                // stops with the wheel, including the initially visible hero.
                master.to(object, {
                  y: drift, duration: end - read, ease: "none",
                  ...(index === 0 && heading ? { x: compact ? 0 : order === 0 ? -12 : 8 } : {}),
                }, read);

                if (index < groups.length - 1) {
                  const exitStart = end + transition * (image && !compact ? 0.05 : stagger * 0.3);
                  const exitDuration = transition * (image ? 0.8 : card ? 0.52 : 0.55);
                  master.to(object, {
                    y: -exitDistance,
                    x: image ? -sideways * direction : 0,
                    scale: image ? 1.06 : 1,
                    rotation: image && !compact ? -direction * 3 : 0,
                    duration: exitDuration, ease: "none",
                  }, exitStart);
                  master.to(object, {
                    opacity: 0, duration: exitDuration * 0.35, ease: "none",
                  }, exitStart + exitDuration * 0.65);
                }
              });

              const symbols = element.querySelectorAll("[data-scroll-cards] > article > span > svg");
              if (symbols.length) master.fromTo(symbols, {
                scale: 0.65, rotation: -18, transformOrigin: "50% 50%",
              }, {
                scale: 1, rotation: 0, duration: transition * 0.3,
                stagger: transition * 0.08, ease: "back.out(1.2)",
              }, start + transition * 0.5);

              if (index === 0) {
                const photo = element.querySelector("[data-hero-photo]");
                const letters = element.querySelectorAll("[data-hero-letter]");
                const rule = element.querySelector("[data-hero-rule]");
                if (photo) {
                  master.fromTo(photo, { scale: 1.06, transformOrigin: "70% 55%" }, {
                    scale: 1, duration: end * 0.85, ease: "power1.out",
                  }, 0);
                  master.to(photo, {
                    scale: 1.04, yPercent: compact ? -2 : -4,
                    duration: transition * 0.8, ease: "none",
                  }, end);
                }
                if (rule) master.fromTo(rule, { scaleX: 0.25, transformOrigin: "left center" }, {
                  scaleX: 1, duration: end * 0.65, ease: "power2.out",
                }, 0);
                if (letters.length) master.to(letters, {
                  yPercent: compact ? -16 : -24,
                  rotation: (letterIndex) => compact ? 0 : (letterIndex % 2 ? 2 : -2),
                  duration: transition * 0.38, stagger: transition * 0.025, ease: "power1.inOut",
                }, end * 0.45);
              }

              if (index < groups.length - 1) {
                master.set(element, { pointerEvents: "none" }, end);
                master.set(element, { opacity: 0 }, end + transition);
              }
              if (overflow > 0) master.to(element, { y: -overflow, duration: overflow, ease: "none" }, scrollStart);
              // Keep the last chapter on screen, including all footer links.
              master.to({}, { duration: end - read }, read);
            });
            ingredients.forEach((ingredient, index) => {
              const restingOpacity = Number.parseFloat(getComputedStyle(ingredient).opacity);
              master.fromTo(ingredient, { opacity: 0 }, {
                opacity: restingOpacity, duration: transition * 0.5, ease: "none",
              }, chapters[1].start);
              chapters.forEach((chapter, chapterIndex) => {
                master.to(ingredient, {
                  y: (chapterIndex % 2 ? -1 : 1) * height * (index ? 0.22 : 0.32),
                  rotation: (chapterIndex + 1) * (index ? -18 : 24),
                  duration: chapter.end - chapter.start, ease: "none",
                }, chapter.start);
              });
            });
            master.fromTo(root.querySelector('[data-story-progress]'), { scaleX: 0 }, { scaleX: 1, duration: travel, ease: "none" }, 0);
          }, root);
        };

        buildTimeline();
        const trigger = ScrollTrigger.create({
          id: "landing-scroll", trigger: root,
          start: () => `top ${header?.getBoundingClientRect().height ?? 0}px`,
          end: () => `+=${travel}`, animation: master, scrub: 0.45,
          onRefreshInit: buildTimeline,
        });
        const refresh = () => {
          cancelAnimationFrame(refreshFrame);
          refreshFrame = requestAnimationFrame(() => { if (!disposed) trigger.refresh(); });
        };
        const scrollToElement = (element: HTMLElement, keyboard = false) => {
          const chapter = chapters.find(({ element: group }) => group === element || group.contains(element));
          if (!chapter && element !== viewport) return;
          const localTop = chapter ? element.getBoundingClientRect().top - chapter.element.getBoundingClientRect().top : 0;
          const offset = keyboard ? Math.min(viewport.clientHeight * 0.3, 180) : 24;
          const inside = chapter ? gsap.utils.clamp(0, chapter.overflow, localTop - offset) : 0;
          const position = chapter ? (inside > 0 ? chapter.scrollStart + inside : chapter.read) : 0;
          window.scrollTo({ top: trigger.start + position, behavior: keyboard ? "instant" : "smooth" });
          if (keyboard) {
            ScrollTrigger.update();
            trigger.getTween()?.progress(1);
            master.time(position);
          }
        };
        const followHash = () => {
          let id: string;
          try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
          const target = id ? document.getElementById(id) : null;
          if (target && viewport.contains(target)) scrollToElement(target);
        };
        const followAnchor = (event: MouseEvent) => {
          if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
          if (!(link instanceof HTMLAnchorElement) || link.target || link.hasAttribute("download")) return;
          const url = new URL(link.href);
          if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search || !url.hash) return;
          let id: string;
          try { id = decodeURIComponent(url.hash.slice(1)); } catch { return; }
          const target = document.getElementById(id);
          if (!target || !viewport.contains(target)) return;
          event.preventDefault();
          if (location.hash !== url.hash) {
            history.pushState(null, "", url.hash);
            window.dispatchEvent(new HashChangeEvent("hashchange"));
          } else scrollToElement(target);
        };
        const followFocus = (event: FocusEvent) => {
          if (!(event.target instanceof HTMLElement)) return;
          const target = event.target;
          // A pointer click must not move its button between press and release.
          // Keyboard focus still brings the next chapter/control into view.
          if (!target.matches(":focus-visible")) return;
          const chapter = chapters.find(({ element }) => element.contains(target));
          const bounds = target.getBoundingClientRect();
          const frame = viewport.getBoundingClientRect();
          if (chapter && (master.time() < chapter.read || master.time() > chapter.end
            || bounds.top < frame.top + 12 || bounds.bottom > frame.bottom - 12)) scrollToElement(target, true);
        };
        const observer = new ResizeObserver(() => {
          const size = [viewport.clientWidth, viewport.clientHeight, ...groups.map((group) => group.offsetHeight)].join(":");
          if (size !== observedSize) { observedSize = size; refresh(); }
        });
        groups.forEach((group) => observer.observe(group));
        observer.observe(viewport);
        if (header) observer.observe(header);
        document.addEventListener("click", followAnchor, true);
        window.addEventListener("hashchange", followHash);
        viewport.addEventListener("focusin", followFocus);
        void document.fonts.ready.then(() => { if (!disposed) { trigger.refresh(); followHash(); } });

        return () => {
          disposed = true;
          cancelAnimationFrame(refreshFrame);
          observer.disconnect();
          document.removeEventListener("click", followAnchor, true);
          window.removeEventListener("hashchange", followHash);
          viewport.removeEventListener("focusin", followFocus);
          trigger.kill();
          motionContext?.revert();
          master.kill();
          root.classList.remove(styles.enhanced);
          root.style.removeProperty("height");
          root.style.removeProperty("--stage-top");
        };
      });
    }, root);
    return () => context.revert();
  }, []);

  return (
    <div ref={rootRef} className={styles.experience} data-landing-scroll>
      <section ref={viewportRef} id="top" className={styles.viewport} data-scroll-stage aria-label="Bros Makhana story">
        <div className={styles.scenery} aria-hidden="true">
          {backdropColors.map((color, index) => <div key={color + index} data-stage-backdrop className={styles.backdrop} style={{ backgroundColor: `var(${color})` }} />)}
          <div data-stage-ingredient className={styles.makhana}><Image src="/images/scroll/floating-makhana.png" alt="" width={1254} height={1254} sizes="(max-width: 767px) 128px, 256px" /></div>
          <div data-stage-ingredient className={styles.mint}><Image src="/images/scroll/mint-sprig.png" alt="" width={1254} height={1254} sizes="(max-width: 767px) 128px, 224px" /></div>
        </div>
        {hero}
        {children}
        <div className={styles.progress} aria-hidden="true"><div data-story-progress /></div>
      </section>
    </div>
  );
}
