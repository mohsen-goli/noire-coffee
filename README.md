# NOIRÉ — Chiaroscuro Editorial Coffee House

A production-quality, 3D-driven storefront for a fictional specialty coffee
house in Frankfurt am Main. Built on the project's existing Next.js App Router +
React Three Fiber + GSAP foundation.

```
Palette   Espresso #2B1B14 · Mocha #76513A · Cream #E8D8BF · Ivory #FAF8F3
Type      Cormorant Garamond (display) · Plus Jakarta Sans (text)
Stack     Next.js 16.5 · React 19 · TypeScript · Tailwind 4 · three 0.185 ·
          @react-three/fiber 9 · @react-three/drei 10 · GSAP 3.15
```

## Running

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npx eslint src   # lint
npx tsc --noEmit # types
```

Fonts are **self-hosted** (`src/fonts/*.woff2`, wired through `next/font/local`)
so the build and the runtime make zero third-party requests.

---

## What was built

| Section | ID | Description |
| --- | --- | --- |
| Navigation | — | Sticky, blur-on-scroll, reading-progress rail, live bag count, full-screen mobile menu with focus trap |
| Hero | `#home` | Live WebGL stoneware cup, saucer, steam, orbiting beans, entrance dolly, pointer parallax |
| Bean to Cup | `#craft` | Six-stage pinned scroll narrative (desktop) / editorial scroll-sheet (mobile) |
| Signature Menu | `#menu` | 15 stated recipes, category filter, detail sheet, quick-add |
| Coffee Origins | `#origins` | Six farms, index/panel selector, flavour compass, whole-bean add-to-bag |
| NOIRÉ Studio | `#studio` | Interactive 3D recipe preview with live material updates |
| Story | `#story` | Ivory manifesto panel + dark chronology |
| Footer | — | Contact, navigation, social, newsletter, marquee |

The cart is a slide-over drawer with quantity controls, subtotal, and
`localStorage` persistence.

---

## Architecture

```
src/
  app/                     layout (fonts, providers) + single-page composition
  components/
    layout/                Navbar, CartDrawer, Footer, NewsletterForm
    sections/              HeroSection, CraftExperience, StorySection
    menu/                  MenuProvider, MenuSection, MenuRow, ProductDialog
    origins/               OriginsSection
    studio/                CoffeeStudioSection
    motion/                RevealEngine (declarative scroll choreography)
    three/                 canvases, scenes, shared 3D primitives
    ui/                    MediaFrame, FlavourCompass, Marquee, SectionHeading
  context/                 CartContext (reducer + persistence)
  data/                    menu, origins, journey stages, customizer options
  hooks/                   reduced motion, media query, WebGL probe, reveal engine
  lib/                     pricing (pure), formatting, cart storage, GSAP registry
  types/                   menu, customizer, cart
```

**Server-first.** Every section is a server component; interactivity is isolated
in leaf client components. The 3D canvases and the GSAP reveal engine are the
only large client bundles, and all canvases are `next/dynamic` with `ssr: false`
so they never inflate the initial HTML payload.

**Data-driven.** The menu, origins and story are plain typed data
(`src/data/*.ts`). Prices are integer cents validated by a pure module
(`src/lib/pricing.ts`) shared by the UI, the cart reducer and the 3D preview —
so the number on a button is always the number in the bag.

**The menu is curated, not a builder.** 15 predefined recipes; each declares the
sizes, milks, ice levels, sweetness levels and toppings it permits
(`allowedModifications`). The detail sheet and the studio only ever offer
permitted options, and the validator rejects anything else.

---

## 3D performance strategy

- **IntersectionObserver-gated frameloop.** Each canvas switches between
  `always` and `never` based on viewport intersection *and* document visibility.
  Off-screen canvases issue zero WebGL work.
- **DPR caps** of `[1, 1.75]` on desktop / `[1, 1.35]` for reduced motion.
- **Shared, ref-counted resources.** Cup lathe geometries, crema canvas textures,
  stoneware PBR maps and the bean geometry are created once and reused; a
  ref-counted cache disposes idle entries off the render path.
- **Transform-only frame loops.** No geometry, texture or material allocation
  happens inside `useFrame`.
- **Reduced motion** freezes the hero to a single `demand` frame and skips
  drifting cameras, orbiting beans, steam and avatar animations.
- **Graceful WebGL failure.** A capability probe plus an error boundary render a
  CSS/SVG still-life fallback; the studio falls back to a typographic plate.

## Animation strategy

One system: GSAP (`ScrollTrigger` for scroll-linked choreography, CSS for hover
and ambient loops). Server markup opts into reveals declaratively via
`data-reveal="fade|up|mask|scale|line"`, which `useEditorialReveal` batches into
ScrollTriggers after hydration. A 2.6 s watchdog force-reveals anything still
hidden, so a script failure can never leave content invisible.

`prefers-reduced-motion` short-circuits every animation path: reveals resolve
immediately, marquees and pulse rings stop, and the pinned story degrades to the
stacked layout.

## Accessibility

Skip link, landmark regions, labelled nav groups, focus-visible rings, 44 px
touch targets, focus-trapped dialogs with focus restoration, `Escape` to close,
live regions for filter/selection feedback, and `aria-pressed` / `aria-expanded`
on all toggles. No ARIA tab patterns are used without real tabpanels.

---

## Photography status

Ten editorial plates were generated for this build and are committed under
`public/images`. The remaining commissions (several drink thumbnails, two
origin plates and the roastery interior) intentionally render the designed
typographic plate instead. Which paths exist is declared explicitly in
`src/data/imageAvailability.ts`; anything not listed is never requested, so the
console stays free of 404s.

**To finish the art direction:** drop the new files into
`public/images/{menu,origins,story}/` using the paths already referenced in
`src/data/menu.ts` and `src/data/origins.ts`, then add each path to
`AVAILABLE_IMAGES`. No component changes are required.

## What is intentionally not wired up

This is a **demonstration storefront**. No backend, payment provider,
inventory service or mailing list is connected, and nothing is presented as if it
were:

- **Checkout** is rendered disabled with an explicit note. The bag persists
  locally (`localStorage`, versioned + sanitised) — see
  `src/lib/cartStorage.ts`, which documents the swap points for a real API.
- **Newsletter** validates locally and states that nothing was transmitted.
- **Social links** point at platform roots rather than invented handles.

## Verification performed

- `next build` — clean; `/` prerendered as static.
- `tsc --noEmit` — no errors.
- `eslint src` — no errors or warnings (including `react-hooks`
  `set-state-in-effect` / `immutability` / `exhaustive-deps`).
- Headless Chromium (WebGL via SwiftShader) at 1440×900, 1280×800, 768×1024 and
  390×844: no console errors, no failed requests, no horizontal overflow.
- Interaction checks: menu detail sheet, add-to-bag from menu/origins/studio,
  quantity changes, cart drawer, reload persistence (2 items survived reload),
  mobile menu open/`Escape`, studio milk switch.
- Reduced-motion emulation: no animations, no hidden reveals, stacked story.
