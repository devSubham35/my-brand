GATE: OFF (no build active)

# Element motion refinement

The follow-up replaces whole-section entrance/exit tweens with separate scroll-scrubbed tracks for headline lines, copy, buttons, images, product cards and feature cards. The initially visible hero moves on the first scroll as well. Objects enter from below, drift at different rates, and leave above the frame; images also scale and rotate slightly on desktop. Card entrances have distinct offsets. Every track belongs to the existing single GSAP master timeline and single ScrollTrigger.

Section containers stay at the viewport origin. Their only translation accommodates content taller than the mobile viewport; their opacity switches only after the individual objects have left. Native scrolling, reduced-motion fallback, anchor mapping, keyboard focus, lifecycle cleanup and commerce handlers remain in place. The existing fonts, palette, copy and images are retained.

The visual review caught two issues and the refinement addresses both: stacked cards now retain spacing as they leave, and the mobile decorative image keeps its original low opacity. CSS transitions no longer compete with GSAP transforms, while the existing hover translation remains available.

Validation: lint, TypeScript and whitespace checks pass. Desktop (1440px) and mobile (390px) scroll captures were reviewed. Captures are in `.taste-skill/shots/element-motion-*`; stitched captures show multiple positions of the same sticky viewport, not separate page panels. The final mobile capture includes the spacing and opacity corrections.

The previous design review had already closed its three-round audit. Invoking its gate for this follow-up returned `GATE: OFF (no build active)`, so there is no new full-audit pass. The earlier waivers, open findings and performance limitations remain documented in [the original review](landing-story-review.md). Production checkout was not exercised by this motion-only refinement.

## Product-led hero revision

The user subsequently selected "Product-led: larger imagery, cleaner layout, less decoration." The existing `PhaseOnePreview` now uses the original photograph across the desktop hero, with a stacked photo below the copy on phones and portrait tablets. Outlined type, tilted frames, caption overlays, stickers and the ticker were replaced by solid brand type, an unframed product image and a small caption. The original launch copy and both anchor destinations remain. `phase-one-preview.module.css` owns the responsive hero styling; obsolete hero overrides were removed from the scroll stylesheet.

UI/UX Pro Max and Frontend Design guided this scoped change. Colours and fonts use the existing brand tokens. Hero links have 48px minimum heights, visible focus styles and decorative icons hidden from assistive technology. The existing master timeline still moves the hero's individual objects; decorative edge ingredients start only when the user reaches products. Commerce logic and the other chapters were not redesigned.

Lint and TypeScript pass. Rendered layouts were reviewed at 320, 390, 820, 1024 and 1440px, plus a 390px reduced-motion capture. The reduced-motion capture uses normal document flow and shows the complete hero. Screenshots are `.taste-skill/shots/product-hero-*.png`. The site has one existing brand theme; no additional dark theme was introduced. These are local layout checks, not a fresh production performance or checkout test.

## Additional motion

The hero now has a longer scroll range for the photograph's zoom-out, the eyebrow rule drawing in, and the headline letters lifting with a small desktop rotation. The first screen remains readable before any scrolling. The heading retains a single accessible name; decorative character spans are hidden from assistive technology. Gallery-link zooms leave the product gallery's state and image hover effects intact. Feature icons have staggered scale/rotation reveals, and hero CTA arrows have 180ms hover/focus feedback.

All scroll effects are children of the existing master timeline. No extra ScrollTriggers, loops, wheel handlers or scroll-driven React state were added. Reduced-motion skips the GSAP effects and the new arrow movement; print styles reset the extra transforms. Lint and TypeScript pass for this revision.

Desktop and mobile captures (`added-motion-1440.png` and `added-motion-390.png`) were reviewed. The review prompted a smaller initial photo zoom to keep the pouch top visible and a quicker card exit to clear the next chapter's label. The browser captures are scroll-position samples, not a frame-by-frame motion or checkout test.
