# MORPH° — 3D Sample-Room Storefront

A working, fictional 3D clothing storefront. Six garments are modelled in code and rendered live in the
browser with React Three Fiber: turn them, recolour them, inspect them, and take them through a complete
demo checkout. No real products, payments, emails, or customer data are involved.

The storefront is dressed as a quiet editorial fashion house — warm paper and ink, Instrument Serif
display type, Archivo body, hairline rules, and a restrained clay accent — so the live 3D garments carry
the colour and attention.

- **Design, architecture, audit, and QA record:** [`DESIGN.md`](./DESIGN.md)
- **Product brief:** [`PRODUCT.md`](./PRODUCT.md)
- **Direction contract:** [`.impeccable/surfaces/home.md`](./.impeccable/surfaces/home.md)

## Run it

Requires Node.js 20+ (developed on Node 24, npm 11) and a WebGL-capable browser.

```bash
npm install
npm run dev        # http://localhost:5173
```

Production build and preview:

```bash
npm run build      # typecheck + Vite production build into dist/
npm run preview    # serves dist/ at http://localhost:4173
```

## Checks

```bash
npm run typecheck  # strict TypeScript, no emit
npm run test       # Vitest: 23 unit tests for commerce, pricing, filtering, validation
npm run verify     # typecheck + tests + production build
```

## What is inside

- **Real-time 3D:** procedural puffer, hoodie, tee, pleated trouser, knit, and cap built from a shared
  tailoring layer (fitted torso, yoke with open neckline, neck wells, sleeve tubes, bands, seams, zips,
  ribbing); locally generated lighting and textures; no external models, HDRIs, or images. WebGL contexts
  are created only when a stage nears the viewport and pause when offscreen; a labelled fallback covers
  WebGL failure.
- **Shop:** category filters (a scrollable pill strip on phones), free-text search across copy and specs,
  sorting, wishlist, live bag with quantity and size editing, and an “After Hours” look that can be added
  in one action.
- **Demo checkout:** field validation, Luhn card check, expiry check, “Fill demo card” helper, and a
  confirmation receipt. Card and address fields stay in component memory and are never stored.
- **Accessibility:** keyboard-complete flows, trapped and labelled dialogs, landmark-contained content,
  visible focus rings per surface, reduced-motion support, and 0 axe-core violations across 11 audited
  states (WCAG 2.2 AA tags).
- **No network calls at runtime:** Instrument Serif and Archivo Variable are self-hosted via Fontsource;
  lighting is local; there are no analytics, cookies, or trackers.

## Honest limits

This is a portfolio-grade **demo**, not a live shop. There is no backend, inventory, tax, payment
processing, email delivery, or order history. The 3D pieces are authored procedural tailoring sculpts,
not cloth simulation. Verification was done in desktop Chrome 158 on Windows; Safari, Firefox, and
physical mobile devices were not exercised here. See
[`DESIGN.md` §9](./DESIGN.md#9-known-limits-and-honest-caveats) for the full caveat list.
