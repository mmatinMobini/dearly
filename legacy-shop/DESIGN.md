# MORPH° — Design & Build Record

**MORPH° is a fictional sample-room label and this repository is its working 3D storefront.**
Drop 01 — *Soft Objects / SS26* — is six garments modelled in code and rendered live in the
browser. Every price, spec, policy, and piece of copy is authored for this demo. There are no real
products, customers, reviews, press, payments, deliveries, or emails.

- **Stack:** Vite 8, React 19, TypeScript 5.9, React Three Fiber 9, three.js 0.188, drei 10.
- **Status:** feature-complete and verified on the production build; see
  [Verification](#verification) and [Known limits](#known-limits).
- **Run it:** `npm install` then `npm run dev` → <http://localhost:5173>.

---

## 1. Direction

**Thesis.** A 3D sample room where clothes are soft sculptural specimens on saturated
pattern-cutter's stages. It refuses the dark neon tech demo and the beige minimal fashion template.

**Own-world.** Cobalt (`#1F3CFF`), acid volt (`#D8FF57`), gallery chalk (`#F2EFE6`), and ink
(`#101114`), with tomato, butter, lilac, and ice-blue specimen stages. Display type is Bricolage
Grotesque; body is Archivo. Soft pill controls sit against squared specimen plates, pattern-cutting
registration marks, and oversized inflated 3D garments.

**Story.** The visitor reads “Clothes with depth”, drags the puffer, understands that every piece
can be turned and recoloured, opens a product, adds a size to the bag, and completes a clearly
labelled demo checkout.

**First viewport.** A drenched cobalt field under the masthead. Giant chalk type fills the left; a
live volt Orbit Puffer rotates on a lime plinth at right, overlapping the last line. A rotate badge
and product chip sit beside it; “Shop the drop” and “Try the fitting room” sit below the copy.

**Content provenance.** All copy, product facts, stage colours, 3D geometry, procedural textures,
and marks were authored for this concept. No stock photography, third-party 3D models, external
HDRIs, or invented social proof are used. Demo status is labelled in the hero meta, ticker, bag,
newsletter, footer, and checkout banner.

**Authoring notes.** The Impeccable engine launcher failed its checksum
(`no checksum for engine 0.1.54 … refusing the unverified download`) and was not retried. The
direction, build, and finish review were therefore produced manually in-session, with Playwright,
Chrome, and axe-core as the checking instruments. The brief lives in `PRODUCT.md` and
`.impeccable/surfaces/home.md`.

---

## 2. Experience map

| Region | Job | What is there |
| --- | --- | --- |
| Header | Wayfinding and live bag state | Wordmark, section nav, search, saved count, bag count; turns solid chalk after scroll. ≤960px it collapses to wordmark, bag, and menu. |
| Hero | State the idea in one viewport | “Clothes with depth.”, live Orbit Puffer with drag + four colourways, quick view chip, two CTAs, three collection facts. |
| Ticker | Set the sample-room tone | Ink/volt marquee; pauses under reduced motion. |
| Shop (`#shop`) | Browse, filter, sort, save | Category pills, search field, sort select, six specimen cards with live 3D preview, colour dots, save toggle, quick view. |
| Fitting room (`#fitting-room`) | Inspect before buying | Ink section. Four-piece picker, interactive 3D stage with spin/zoom/reset controls, colourways, sizes, fit note, composition, add-to-bag, full-details modal. |
| The look (`#look`) | Sell a complete outfit | After Hours: 3-piece still life on lilac, item quick views, total ($464), “Add the look to bag”. |
| Why 3D (`#why-3d`) | Explain the interaction model | Three-step explanation beside an interactive Loop Cap in Volt. |
| Newsletter | Capture interest honestly | Email validation and a success state that states nothing was sent or stored. |
| Footer | Close and disclaim | Back-to-top wordmark, section links, contact placeholder, demo disclaimer, oversized outlined brand sign-off. |
| Overlays | Complete the purchase loop | Quick view (`ProductModal`), mobile menu, search, bag/saved drawer, checkout + confirmation, toast stack. |

Sections link from the header, footer, and mobile menu with anchor links; all have
`scroll-margin-top` so headings clear the fixed header.

---

## 3. Visual system

### 3.1 Colour

Tokens live in `src/styles/tokens.css`.

| Token | Value | Role |
| --- | --- | --- |
| `--cobalt` / `--cobalt-deep` | `#1f3cff` / `#152bd6` | Hero field, mobile menu, primary action, focus ring on chalk |
| `--volt` / `--volt-bright` | `#d8ff57` / `#e4ff7c` | Primary CTA, live/product accents, plinth, focus ring on ink |
| `--chalk` / `--chalk-deep` / `--paper` | `#f2efe6` / `#e7e2d6` / `#fffdf7` | Gallery surface, text on ink, field backgrounds |
| `--ink` / `--ink-soft` | `#101114` / `#1b1c22` | Type, ticker, fitting room, footer, dark panels |
| `--tomato`, `--butter`, `--lilac`, `--ice`, `--sand`, `--moss` | `#ff5c3a`, `#ffd75e`, `#c9b8ff`, `#b9d8ff`, `#d8c7a8`, `#3e5641` | Product colourways and specimen stages |
| `--muted` / `--muted-on-ink` | `#5c5a53` / `#b9b6ad` | Secondary text on chalk / assumed on ink |
| `--error` / `--error-bg` / `--error-line` | `#a4261c` / `#fbe7e2` / `#e2a69c` | Form errors and invalid fields |

Each product carries its own `stage: { bg, ink }`, injected as `--stage-bg` / `--stage-ink` so
plates, corners, figure labels, tags, notes, and focus rings re-theme together. The six stages are
Cobalt, Butter, Lilac, Ice, Tomato, and Volt.

Contrast ratios used in the system (computed, WCAG relative luminance):

| Pair | Ratio | Use |
| --- | --- | --- |
| Chalk on Cobalt | 5.80:1 | Hero copy, mobile menu, news headline |
| Ink on Volt | 16.51:1 | Primary buttons, active fitting tab |
| Cobalt on Chalk | 5.80:1 | Links and primary actions on light |
| Muted `#5c5a53` on Chalk | 6.00:1 | Supporting copy, labels |
| Ink on every stage (lowest: Tomato) | 6.15:1 | Stage labels and tags |
| Chalk on Cobalt at 86–94% opacity | 4.64–5.27:1 | `stage-fig` labels over canvas |
| Error on Chalk / on error background | 6.36:1 / 6.14:1 | Field errors |
| Translucent chalk on Cobalt | **must be ≥88%** | 80% was 4.19:1 and was corrected to 92% (5.13:1) |

Rules: no gradient text, no frosted-glass decoration, no colour-only status, and no CSS-generated
textures standing in for content.

### 3.2 Typography

- **Display:** `Bricolage Grotesque Variable` — section titles, prices, garment names, numeric
  badges. Tight tracking (`-0.03em` to `-0.045em`), line-height 0.92–1.0, weight 640–760.
- **Body/UI:** `Archivo Variable` — paragraphs, labels, controls. Uppercase micro-labels use 0.12em
  tracking at 700–720 weight; body copy stays sentence case.
- **Mono fallback token** (`--font-mono`) exists only as a system stack; no third font is loaded.
- **Hosting:** both families are self-hosted via `@fontsource-variable` imports in `src/main.tsx`.
  The build emits latin, latin-ext, and vietnamese woff2 subsets; the browser fetches only the
  subsets it needs. No Google Fonts or CDN requests are made.
- **Scale:** fluid `clamp()` display sizes (hero up to 10.9rem, section titles up to 5.6rem) with
  fixed minimums so mobile stays legible at 360px.

### 3.3 Geometry, space, and elevation

- Shell max width 1360px; gutter `clamp(20px, 4vw, 56px)`; fixed header 76px.
- Radii: `6px` specimen plates (squared, print-like), `12px` cards/panels, `10px` fields, `999px`
  pills/buttons. The tension between squared plates and round controls is intentional.
- Shadows are soft and offset (`--shadow-soft`, `--shadow-lift`, `--shadow-float`); no hard
  outlined boxes or glass panels.
- Authored marks in `src/components/Marks.tsx`: registration cross, orbit glyph, spark, wordmark,
  plate corners; favicon is hand-written SVG (`public/favicon.svg`). Icons come from `lucide-react`
  and are always `aria-hidden` next to text or paired with an accessible name.
- No eyebrow/kicker labels above headings. Numbered sequence markers (01–03) appear only inside the
  Why 3D ordered list, not as decorative kickers.

### 3.4 Motion

- `--ease-out` (`cubic-bezier(0.2, 0.8, 0.2, 1)`) for drawers and reveals; `--ease-snap` for
  micro-interactions. Durations are 160–280ms for UI, with the ticker at 40s and badges at 16s.
- 3D garments spin via `useFrame` damping or OrbitControls `autoRotate`; the hero puffer and product
  cards use passive rotation, fitting room/quick view/look/why-3D are draggable.
- `prefers-reduced-motion: reduce` stops auto-spin, ticker, orbit badge, reveal transitions, and
  smooth scrolling, and shortens overlay animation to none. Drag rotation still works because it is
  user-driven.

### 3.5 Breakpoints

`landing.css`: 1100, 960, 720, 620, 560, 380px. `overlays.css`: 980, 880, 620, 380px.
`components.css`: 560px. `base.css`: reduced-motion. Verified at 1440, 1024, 820, 390, and 360px;
no horizontal overflow at any of those widths.

Key responsive behaviours:

- ≤960px: primary nav, header search, and header saved button hide; the menu button exposes
  section links, search, Saved (n), and Bag (n). Ticker and hero stack cleanly.
- ≤720px: shop grid collapses to two columns at tablet and one column on phones; fitting room,
  look, and why-3D stack vertically; hero title scales to viewport.
- Mobile quick view becomes a full-height sheet with a sticky close button; stage tools become
  icon-only (labels remain in `aria-label`).
- Checkout becomes a single scrolling column: summary first, fields below, submit at the end.

---

## 4. The 3D system

All garments are procedural React Three Fiber models. Nothing is a photograph, video, or GLB.
The geometry layer (`src/three/geometry.ts`) provides parametric surfaces, tubes, superellipse
rings, front-patch sweeps, and Catmull-Rom curves; each garment (`src/three/garments/*`) composes
those into a distinct silhouette. `SoftMaterial.tsx` supplies finish presets (shell, fleece, jersey,
knit, twill, cap, rib, rubber) and `textures.ts` paints procedural canvas bump/print textures
(including the wordmark, tee print, and cap print) at runtime. No network model, texture, or HDRI
request occurs.

| Piece | Model notes | Stage |
| --- | --- | --- |
| Orbit Puffer — $248 | Baffled cropped puffer with funnel collar, zip, pockets, cuffs, hem | Cobalt |
| Halo Hoodie — $148 | Rolled hood, drawcords, kangaroo pocket, dropped sleeves | Butter |
| Drape Tee — $78 | Boxy jersey body with drape folds and original chest print | Lilac |
| Pleat Trouser — $168 | High-rise wide leg with double pleats, creases, pockets | Ice |
| Cloud Knit — $188 | Chunky rib crewneck with balloon sleeves and rib knit shading | Tomato |
| Loop Cap — $48 | Six-panel crown, pre-curved brim, button, strap, front embroidery | Volt |

**Lighting.** `LightRig` uses local `Lightformer` panels inside a drei `<Environment>` to build the
reflection map in-process (no external HDR). `ToneGrade` switches the renderer to Khronos PBR
`NeutralToneMapping` so vivid colourways stay near their swatch colours. Interactive stages add
`ContactShadows`; the hero adds a volt plinth.

**Framing.** `GARMENT_VIEW` in `Garment.tsx` holds per-piece scale, y-offset, camera distance, and
target height. `FitCamera` pulls the camera back by aspect ratio (with a per-stage `maxZoomOut`)
so garments never clip in narrow plates or the mobile sheet. `FitCamera` also saves the controls
state so Reset returns to the fitted view. Camera fov is 29–30°.

**Controls.**

| Stage | Drag / orbit | Spin | Zoom | Reset | Recolour |
| --- | --- | --- | --- | --- | --- |
| Hero | Yes | Auto (off on reduced motion / offscreen) | No | n/a | Four dots on the chip |
| Product cards | No (passive) | Auto | No | n/a | Colour dots |
| Quick view | Yes | Toggle via stage tools | ± + Reset | Yes | Inside the modal |
| Fitting room | Yes | Toggle via stage tools | ± + Reset | Yes | Inline picker |
| After Hours look | Yes | Auto | No | n/a | Fixed styling |
| Why 3D cap | Yes | Auto | No | n/a | Fixed Volt |

**Rendering lifecycle.** `ViewerStage` and `LookStage` mount a lightweight placeholder until
`useInView` (linked to `useLatched`) first brings the stage near the viewport. Only then is a
WebGL canvas created. Once created it stays mounted; offscreen canvases switch `frameloop` to
`demand` so they do no continuous work. On the first production load only the hero canvas is
created; offscreen stages initialise as they approach view. DPR caps range from 1.5 (cards) to 1.85
(hero), and environment resolutions from 64 to 256.

**Fallback and equivalence.** Each `<Canvas>` has a `StageFallback` for WebGL failure and an
accessible name (interactive stages are `role="img"` with drag instructions; passive cards are
`aria-hidden` decorations). All information needed to shop — name, price, colourway, size, fit,
composition, care, specs — exists as DOM text outside the canvas, so the store is fully usable
without WebGL. Screen-reader and keyboard users operate the surrounding buttons and pickers.

**What it is not.** These are authored sculptural forms with procedural material cues, not cloth
simulations or digital twins of physical samples. There is no AR, no body avatar, and no saved
camera state.

---

## 5. Commerce, state, and data

### 5.1 Catalog

Six products, authored in `src/data/products.ts`: Orbit Puffer ($248, Outerwear), Halo Hoodie
($148, Tops), Drape Tee ($78, Tops), Pleat Trouser ($168, Bottoms), Cloud Knit ($188, Tops), Loop
Cap ($48, Accessories, one size). Apparel runs XS–XL. Default colourways are Volt (puffer), Cobalt
(hoodie, tee, Cloud Knit, cap), Sand (trouser). Loop Cap has only `One size`.

### 5.2 Catalog controls

- Category pills: All, Outerwear, Tops, Bottoms, Accessories.
- Free-text search matches name, category, tagline, description, fit, composition, details, and
  colourway names, not just titles (e.g. “twill” finds Pleat Trouser and Loop Cap).
- Sort: Featured, Price low → high, Price high → low, Name A–Z.
- Result count, active filter summary, reset; empty state offers a reset action.

### 5.3 Bag and saved

- Bag lines are keyed by product + colour + size. Adding an identical line increments quantity
  (clamped 1–9). Changing size renames the line in place, or merges quantities when a line with
  the target size already exists. Removing the last quantity removes the line.
- Saved items are one per product; saving again with a different colour replaces the colour.
- “Add the look to bag” adds Orbit Puffer (Volt/M), Pleat Trouser (Sand/M), Loop Cap (Tomato/One
  size), opens the bag, and shows a toast.
- Shipping: free standard over $150, otherwise $12 standard; express is $24. The bag shows
  progress toward the free threshold. Totals are always recomputed from catalog prices, never from
  stored values.
- Persistence: `localStorage` key `morph.shop.v1` stores only `{ bag, saved }`. It is untrusted
  input on read: `sanitizeShopState` drops unknown products, repairs keys, clamps quantities,
  merges duplicates, and rejects invalid colourways/sizes. Storage failures (private mode, quota)
  are caught; the shop keeps working in memory.

### 5.4 Checkout (demo)

- Entry from the bag footer; banner and button copy state it is a demo with no real charge.
- Fields: email, first/last name, street address, city, postal code, country (15 options), delivery
  (standard/express), name on card, card number, expiry (MM/YY), CVC. Formatting helpers mask card
  number and expiry; Luhn validates the number; expiry must be a real month and not past.
- Validation runs on blur and on submit; errors are inline, `aria-invalid` + `aria-describedby`
  are wired, and submit focuses and scrolls to the first invalid field.
- “Fill demo card” inserts test number `4242 4242 4242 4242`, a dynamic future expiry
  (`12/YY`, three years ahead), CVC `424`, and the shopper's name or “Demo Shopper”.
- Placing an order runs a short pending state, creates a readable `MORPH-…` order number, stores a
  snapshot with only the card's last four digits, clears the bag, empties the form, and shows a
  confirmation receipt (items, delivery, totals, masked card, demo disclaimer).
- **Privacy boundary:** Card fields are component-local; the card number, expiry, CVC, email, and
  address are never written to storage, the form is emptied when an order is placed, and the
  fields disappear when the checkout unmounts. Only the last four digits appear in the in-memory
  confirmation. The newsletter does not persist its email either.
- There is no backend, inventory reservation, tax, or fulfilment. “Continue shopping” closes the
  overlay and returns to the shop.

### 5.5 Overlay stack

Only one primary overlay is open at a time (`ShopContext` closes others when opening one). Overlays
render in `App.tsx` after the footer: menu, search, quick view, bag/saved, checkout, toasts.
`useBodyScrollLock` uses a counter so nested/transitioning overlays release the lock correctly.
`useFocusTrap` focuses the first `[data-autofocus]` or first visible focusable, traps Tab/Shift+Tab,
and restores focus to the trigger on close. Escape closes the top overlay; clicking the scrim
closes it. Quick view is keyed by product + colour so state resets between products.

### 5.6 Toast feedback

Adding to bag, saving/removing, adding the look, and saving a colourway produce a short toast stack
(max three visible). Actionable toasts (“View bag”, “View saved”) persist 5.2s; others 3.6s. Toasts
use a status region and labelled close buttons.

---

## 6. Accessibility

**Target:** WCAG 2.2 AA.

**Built in**

- One `<main>`, one banner, one contentinfo; one `<h1>`; logical h2/h3 order. Overlay headers and
  footers are plain `<div>`s so they do not create duplicate landmarks. Dialogs are `<div>`s with
  `role="dialog"`, not misused `<aside>`s.
- Skip link to `#main`; visible `:focus-visible` rings using per-surface `--focus-ring`.
- Custom controls are real `<button>`s with `aria-pressed` where they toggle (pills, swatches,
  sizes, save, auto-spin, tabs). Groups are labelled (`role="group"` with `aria-labelledby` /
  `aria-label`); generated picker label IDs use `useId()` so two pickers never collide.
- Colour selection is never colour-only: every swatch has a name visible or in its accessible
  name, and the active colour appears as text beside the picker.
- Dialog focus trap, initial focus, Escape, scrim click, focus return, scroll lock.
- `aria-live="polite"` on selected colour/size readouts; field errors have `role="alert"` in the
  form-level summary and are associated inline.
- Quick view, bag, search, checkout, and mobile menu are labelled by their visible heading or an
  `sr-only` heading.
- Accessible-name checks: the header bag's name is “Bag {n} item(s), open bag”, containing its
  visible “Bag {n}”; quick-view triggers start with “Quick view” before visible text; search
  results start with “Open”; the look items include their visible size and price. No `aria-label`
  overrides visible wording.
- Reduced-motion and no-WebGL paths keep all shopping functionality.
- Text over translucent panels was raised to pass 4.5:1 (hero lede/meta, news copy, menu note,
  bag count), and the Why 3D figure label was raised to 94% opacity.

**Automated audit.** axe-core 4.14.1 (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`,
`best-practice`) was run through Playwright in Chrome 158 on Windows against the running app across
**11 states**: desktop landing top, desktop shop, quick view dialog, bag drawer, checkout initial,
checkout with validation errors, confirmation, search empty, search with results, mobile landing
(390px), and mobile menu. Result: **0 violations in every state.**

The audit also reports “incomplete” colour-contrast nodes where axe cannot compute a background:
text over WebGL canvases, decorative registration marks, gradient/overlap layers, and native
`<select>` controls. These were reviewed manually: stage labels use the ratios in §3.1, native
selects are ink-on-paper, and decorative marks are `aria-hidden` or non-text. The raw audit output
and the audit script are kept with the review artefacts, not in the shipped bundle.

**Manual checks.** Keyboard traversal of every overlay, Escape/scrim close, focus return, first
invalid field focus after submit, form label associations, dialog names, touch targets (minimum
38–44px controls), 200% zoom reflow smoke-check at 1024 and 820px, and screen-reader naming via the
accessibility tree for custom controls. See [Known limits](#known-limits) for what was not tested.

---

## 7. Engineering

### 7.1 Project shape

```
index.html                 Vite entry, meta, no-script message
public/favicon.svg         Authored mark
src/
  App.tsx                  Page composition + overlay mounting
  main.tsx                 Fontsource CSS, style order, React root
  components/              Header, Hero, Ticker, Shop, ProductCard, FittingRoom, LookSection,
                           Why3D, Newsletter, Footer, overlays (ProductModal, CartDrawer,
                           SearchOverlay, Checkout, MobileMenu, Toasts), controls, Marks
  data/products.ts         Catalog, colourways, copy, LOOK
  hooks/                   useInView/useLatched, useMediaQuery, useOverlay
  lib/                     commerce (reducer, sanitize, pricing, filtering), validation, format,
                           scroll, style, types + unit tests
  store/ShopContext.tsx    Reducer state, persistence, overlay orchestration, toasts
  three/                   ViewerStage, HeroStage, LookStage, Garment, Studio, geometry,
                           SoftMaterial, textures, parts, garments/*
  styles/                  tokens, base, landing, components, overlays
```

TypeScript is strict (`tsc --noEmit` inside `verify` and `build`). The reducer uses exhaustive
`never` checks; catalog ids, colourway ids, sizes, and filter/sort keys are typed unions.

### 7.2 Performance notes

- Fonts: self-hosted woff2 subsets, no external requests.
- 3D: offscreen stages defer WebGL creation (`useLatched`) and pause their render loop; passive
  stages use a single `useFrame` spinner with damped speed; env maps are generated once per canvas
  (`frames={1}`); contact shadows are baked for one frame (`frames={1}`); DPR and env resolution
  are tuned per stage.
- State: one context with `useReducer` and memoised actions/value; bag/saved persistence touches
  only `{ bag, saved }`; catalog filtering is pure and small (six items).
- Images: none. All graphics are 3D or inline SVG, so there are no image decode or CLS costs.
- Production output (last `npm run build`): single JS entry **1,335 kB minified / ~370 kB gzip**,
  CSS **64.35 kB minified / 12.97 kB gzip**, six font subset files. Vite prints its >500 kB chunk
  advisory because three.js ships with the initial hero; the app is one page and the hero is the
  primary content, so it is intentionally not split into a separate load. This is the main
  remaining performance lever (see below).
- Local headless measurement (Chrome 158, software GPU, production preview): JS + CSS + fonts +
  icon transfer ≈ 457 kB on first load; `networkidle` ≈ 1.1s. First Contentful Paint was ≈ 1.9s in
  that software-rendered environment; the WebGL context creation can block the main thread for
  seconds without a GPU. Numbers on real GPU hardware will differ and should be re-measured before
  any public launch.

### 7.3 Dependencies and security

- Runtime dependencies are limited to React, three.js/R3F/drei, lucide-react, and two Fontsource
  variable families.
- Dev dependencies add Vite, TypeScript, Vitest, `axe-core`, and `playwright-core` (QA only).
- `npm audit` (last run at handoff): **0 vulnerabilities**.
- No secrets, environment variables, analytics, trackers, cookies, or network APIs.
- Untrusted input is limited to localStorage state (sanitised), form values (validated, never sent
  or stored), and search/filter strings (rendered as text, never HTML).

---

## 8. Verification

### 8.1 Commands

| Command | Result at handoff |
| --- | --- |
| `npm run typecheck` | Pass, 0 errors |
| `npm run test` | Pass, 2 files / **23 tests** |
| `npm run build` | Pass; 2,262 modules; chunk-size advisory only |
| `npm run verify` | Pass (typecheck + tests + build) |

Unit tests cover merging identical bag lines, separate sizes, rejecting invalid colours/sizes,
quantity clamping/removal, size change in place and with collision, adding the look, saved toggle
behaviour, malformed-storage recovery, shipping threshold, catalog-priced totals, category +
free-text filtering and sorting without mutation, fabric/detail search, empty results, card
formatting, Luhn, expiry validity, empty-field errors, invalid email/postal/expired card, and
order-number format.

### 8.2 Browser flows (Playwright + installed Chrome, headless)

Run against **both** the Vite dev server and the built production preview:

- **Desktop 1440×900 flow (all pass, 0 console errors):**
  1. Hero quick view → recolour → choose size → add to bag; toast; bag count; saved-empty state.
  2. Bag: quantity +1, cycle size, remove line, open empty Saved tab, Escape returns to page.
  3. Shop: category filter, sort, free-text search, reset, save an item (aria-pressed + toast).
  4. Saved drawer: add saved item to bag; empty state; switch tabs.
  5. Fitting room: switch piece, choose Tomato and XL, add to bag, open Full details from the
     selected colour.
  6. Look: add all three pieces; drawer opens with six lines and total $1,256 (after earlier
     items); quantities and totals reconcile.
  7. Search overlay: query “twill”, open result in quick view, Escape.
  8. Checkout: submit empty → form alert, 10 field errors, focus on first invalid; fill contact +
     demo card + express; place order; confirmation shows order number, items, totals, and last
     four digits only; bag cleared; localStorage contains no email, address, or card data;
     “Continue shopping” closes and scrolls to shop.
- **Mobile 390×844 flow (all pass, 0 console errors):** menu → anchor link; quick view sheet →
  size → add; bag quantity/size; checkout summary-first layout, errors, demo fill, confirmation;
  mobile search empty and results; menu → Saved (1) → saved drawer.
- **Overflow checks:** `scrollWidth === innerWidth` at 1440, 1024, 820, 390, and 360px.
- **Reduced motion:** flows and axe runs use `reducedMotion: 'reduce'`; autospin/ticker/reveals
  stop and the store remains usable.
- **Visual review:** every major section and overlay was screenshotted and eyeballed on desktop,
  tablet, and phone; failures found along the way (modal clipping, 6-line checkout summary, look
  composition, hero framing, mobile saved reachability) were fixed and rechecked. See
  `.impeccable/review/`.

### 8.3 Review evidence

Raster files are **review artefacts only** and are not imported by the app; the shipping bundle
contains zero raster assets beyond the authored SVG favicon. The canonical review frames live in
`.impeccable/review/` and were captured with Playwright driving the **production preview build** at
1440×900 (desktop), 1024×768, 820×1100, 390×844, and 360×800, unless noted. They are unedited
viewport captures; animations are disabled for each shot.

| Group | Files | What it shows |
| --- | --- | --- |
| Desktop landing | `desktop-01-hero.png`, `desktop-02-full.png`, `desktop-section-shop.png`, `desktop-section-shop-2.png`, `desktop-section-fitting-room.png`, `desktop-section-look.png`, `desktop-section-why-3d.png`, `desktop-section-news.png`, `desktop-section-footer.png` | Final 1440px hero, full page, and each section |
| Product stages | `card-1.png` … `card-6.png`, `static-fitting.png` | Each specimen plate and the fitting-room stage, captured with reduced motion |
| Desktop overlays | `desktop-modal-puffer.png`, `desktop-modal-hoodie.png`, `desktop-modal-cap.png`, `desktop-cart.png`, `desktop-cart-full.png`, `desktop-saved.png`, `desktop-shop-saved.png`, `desktop-search.png`, `desktop-fitting-hoodie.png`, `desktop-checkout.png`, `desktop-checkout-errors.png`, `desktop-checkout-filled.png`, `desktop-confirm.png` | Quick views, bag/saved tabs, search, fitting state, checkout states, and confirmation |
| Mobile landing | `mobile-01-hero.png`, `mobile-section-shop.png`, `mobile-section-fitting-room.png`, `mobile-section-look.png`, `mobile-section-why-3d.png`, `mobile-section-news.png`, `mobile-section-footer.png` | Final 390px page |
| Mobile flows | `mobile-menu.png`, `mobile-pdp.png`, `mobile-pdp-scrolled.png`, `mobile-cart.png`, `mobile-saved.png`, `mobile-search-empty.png`, `mobile-search-cobalt.png`, `mobile-checkout.png`, `mobile-checkout-summary.png`, `mobile-checkout-errors.png`, `mobile-checkout-filled.png`, `mobile-confirm.png`, `mobile-confirm-bottom.png` | Menu, quick view, bag, saved, search, checkout, confirmation |
| Other viewports | `small-desktop-1024-hero.png`, `small-desktop-1024-pdp.png`, `tablet-820-hero.png`, `tablet-820-shop.png`, `small-mobile-360-hero.png` | Breakpoint checks |
| Earlier iteration frames | `look-stage.png`, `desktop-look-current.png`, `mobile-menu-saved-count.png`, `flow-failure.png`, `recheck-pdp-1440.png`, `recheck-pdp-1024.png`, `recheck-pdp-900.png`, `recheck-look-stage.png`, `recheck-checkout-6lines.png` | Working notes from tuning (framing, look composition, a caught flow failure, the six-line summary fix). Kept as history, not claims about the final state. |

Provenance summary for the canonical set (the 54 files captured 10:19–10:24): captured 26 December
2026 in Chrome 158 (`158.0.8127.108`) via `playwright-core` 1.66.1 against the local production
preview (`vite preview`, port 4173) of this workspace, with no post-processing. The desktop flow
frames were taken 10:19–10:20, the mobile flow frames 10:20–10:21, and the full-page, section,
card, and extra-viewport frames 10:22–10:24 (product cards and the fitting still with reduced
motion). All are 1× CSS-pixel captures. The nine files above are the only earlier frames.

### 8.4 Product decisions worth knowing

- Copy is intentionally specific and dry; no superlatives, fake reviews, fake press, fake scarcity,
  or countdowns.
- Prices are plausible demo values, not market research.
- “Free standard shipping over $150” and “express $24” are demo rules chosen to make the progress
  meter and checkout math visible.
- Saved items are simple (one colourway per product) to keep the drawer legible on phones.
- The Loop Cap is one-size; the fitting room and quick view show the single “One size” pill rather
  than fake sizes.
- The fitting room keeps four pieces because those silhouettes reward close inspection; the look
  and shop still cover all six.

---

## 9. Known limits and honest caveats

1. **Demo commerce.** No backend, payment processor, email delivery, inventory, tax, account
   system, or order history. Orders vanish when the checkout closes. Nothing is charged or sent.
2. **3D is authored sculpture, not cloth physics.** Garments are procedural forms tuned for
   recognisable silhouettes and colourway fidelity. They do not simulate fabric mechanics or map to
   physical garment patterns.
3. **WebGL dependency for the 3D layer.** Without WebGL, stages show labelled fallbacks and all
   shopping, pricing, bag, and checkout flows still work. The canvas itself is not operable by
   screen readers; equivalent product information is in the DOM.
4. **Accessibility evidence is automated plus manual, not a certified audit.** axe-core reports 0
   violations in 11 states; manual keyboard/visual checks were done. No NVDA/JAWS/VoiceOver run,
   no 400% text-spacing test, and no physical-device lab pass were performed. Those should happen
   before a real launch.
5. **Performance numbers are from a headless software-GPU environment.** The single JS chunk
   triggers Vite's size advisory; further gains would come from splitting/deprioritising three.js
   for a non-3D fallback, compressing/downscaling environment maps, or moving below-the-fold
   sections to lazy modules. Offscreen WebGL is already deferred.
6. **Browser scope.** Verified in desktop Chrome 158 on Windows. Safari/Firefox/iOS/Android were
   not exercised in this environment; R3F/WebGL behaviour and 100dvh mobile sheets should be
   spot-checked there before launch.
7. **Impeccable engine unavailable.** The launcher refused to download engine 0.1.54 on checksum
   mismatch, so this build is code-led and manually reviewed. `.impeccable/` holds the brief and
   review frames, not engine output.
8. **QA scripts.** The Playwright flow scripts and axe runner live outside the repo in the
   session's temp workspace; the repo ships Vitest tests and the tokens/docs above. `playwright-core`
   and `axe-core` remain in `devDependencies` so the audit can be re-run or the scripts promoted
   into CI.
9. **Not initialised as a git repository.** No commits or tags exist; the workspace is the source
   of truth.

---

## 10. Verdict

The storefront does what it set out to do: six garments exist as real-time 3D objects you can turn,
recolour, inspect, and buy through a complete, honestly labelled demo purchase flow. It is
responsive, keyboard-operable, reduced-motion aware, passes its unit tests and production build,
has zero axe-core violations across 11 audited states, and has been driven end to end on desktop
and mobile against the production bundle with no console errors.

It is finished as a portfolio-grade **demo storefront**. It is not a real shop: do not attach a
payment processor and call it production without adding a backend, order handling, privacy policy,
real product data, and assistive-technology/device testing.

— Built and reviewed 26 December 2026.
