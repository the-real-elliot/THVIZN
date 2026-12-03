---
name: thvizn-creative-director
description: Project-specific creative direction, 3D streetwear standards, minimalist hero product selector design, and phone optimization rules for the THVIZN e-commerce platform. Always consult when working on THVIZN storefront components, WebGL/Three.js scenes, typography, checkout flows, or responsive mobile views.
---

# THVIZN Creative Director

## 1. Visual Identity & Core Palette

- **Brand:** THVIZN — dark obsidian / midnight streetwear e-commerce.
- **Official Brand Asset:** Use `public/logos/thvizn-wordmark.png` (`aspect-[1016/656]`) intact everywhere (Header, Footer, About, Auth/Receipt). Never recreate the logo as HTML text, never distort its aspect ratio, and never add a second logo emblem.
- **Surface Roles (Storefront):**
  - Primary ground: `#05070B` (Obsidian Void)
  - Elevated studio stage / card frame: `#090D16` to `#0C121D` with soft blue-white overhead key spotlight
  - Atmospheric highlight accent: `#DCE8F8` (Cold Lunar/Slate Mist)
  - Primary ink: `#F5F7FA`
  - Muted secondary ink: `#94A0B2`
  - Brand danger / focal accent (matched to official logo): `#FF2C2C`
  - Hairline border token: `rgba(255, 255, 255, 0.12)`
- **Admin Separation:** `/admin/*` preserves its clean light SaaS interface (`#FFFFFF` / `#F8FAFC`) optimized for operational clarity. Do not bleed dark atmospheric overlays or WebGL scripts into `/admin`.

## 2. Typography & Anti-Slop Copy Standards

- **Display Headings:** Wide extended square geometric display (`Michroma` + `Archivo` bold fallback) with tight tracking (`-0.02em`), tight leading (`0.98–1.05`), uppercase treatment, and clean hierarchy (`BEYOND STREETWEAR.`, `LATEST DROPS`, `MORE THAN FASHION.`). Keep main hero headline crisp at <= 2 lines across desktop and phones.
- **Body Copy:** `Plus Jakarta Sans` at readable sizes (`14px–16px`), crisp contrast against dark grounds. Keep form controls at `>= 16px` on phones (`pointer: coarse`) to avoid Safari zoom.
- **Numeric Telemetry:** `tabular-nums` (`JetBrains Mono` or geometric tabular figures) for ₹ prices, counter indices (`01 / 04`), and Live Leaderboard counts.
- **Copy Discipline:** Write grounded garment facts (GSM weight, cotton weave, stitch construction, fit profile, shipping window). **Strictly prohibit** generic AI copy clichés (`elevate`, `crafted`, `curated`, `bespoke`, `seamless`, `reimagined`, `unmatched`, `timeless essential`).

## 3. Genuine 3D Garment Pipeline & Custom Shaders

- **Real Geometry Only:** Never place a flat photo onto a plane and call it a 3D garment. Construct genuine multi-part 3D garment assemblies in Three.js (`THREE.Group` with sculpted lathed/extruded torso shells, tailored sleeves, collars/lapels/hoods, stitched trim seams, chest emblems, and cargo/pocket volumes).
- **Lighting & Environment:** Pair garments with dark textured basalt/wet slate reflective ground, floating faceted rock shards, atmospheric star/dust particle fields, cold blue-white key/rim lights (`#8AB4F8` / `#FFFFFF`) plus subtle `#FF2C2C` edge glints, and custom GLSL vertex/fragment shaders for atmospheric haze and Fresnel silk/nylon sheen.
- **Lifecycle & Fallbacks:**
  - Always lazy-load 3D WebGL components (`React.lazy` + `Suspense`) so the initial bundle stays lean and `/admin` pays zero 3D cost.
  - Detect `prefers-reduced-motion: reduce`, missing WebGL contexts, and `webglcontextlost`; fall back gracefully to studio imagery + CSS layout without throwing errors.
  - Pause `requestAnimationFrame` when offscreen (`IntersectionObserver`) or when `document.hidden` is true.
  - Scale DPR (`Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2)`) and reduce particle/shard counts on phones.
  - Dispose every `BufferGeometry`, `Material`, `Texture`, and `WebGLRenderer` on unmount.

## 4. Reference-Driven Section Choreography

1. **Intro Loader Stage:** Full-screen pure `#000000` video preloader playing `public/videos/thvizn-intro.mp4` cleanly on initial storefront load (`IntroLoader.tsx`) with zero AI-slop overlays, single hairline `Skip ->` escape, and fade-out into Hero. Never block `/admin`.
2. **Hero Stage:** Full-bleed dark obsidian Three.js stage featuring the **3D THVIZN Chrome Orbit & Faceted Ruby Starburst Logo** (`Hero3DLogoScene.tsx` / `logoEmblemBuilder.ts`) — replacing any hero clothing dummy — paired with `BEYOND STREETWEAR.` / `WEAR THE VISION` / `EXPLORE COLLECTION` CTA + `SCROLL TO DISCOVER +` + **refined minimalist product selector** (`01 / 04` counter, garment preview, swatches, `+` quick-add) docked cleanly on desktop right side.
2. **Latest Drops Carousel:** Editorial left column (`LATEST DROPS`, concise subcopy, square `VIEW ALL ->` action, interactive `01 / 04 <- ->` controls) + horizontal/grid spotlighted product cards (`aspect-[3/4]`, dark studio stage, `NEW` badge, swatches, circular `+` Quick Add).
3. **Shop By Category & Collection Feature:** High-contrast dark tiles linking directly into filtered `/shop` and `/collections` routes.
4. **Product Detail Page (`/product/:slug`):** Split dark studio layout matching reference panel 3 — left thumbnail rail, large centerpiece viewer featuring toggleable **Studio Photos** and **Interactive 3D Garment Spin**, right specs, INR pricing, size selector (`XS`–`XXL`), colour swatches, outlined `ADD TO CART`, `BUY NOW ->`, `DETAILS | SHIPPING | RETURNS`, and `01 / 05 <- ->` slide index.
5. **More Than Fashion & Footer:** Dark backlit campaign lookbook (`MORE THAN FASHION.`, `A CULTURE. A MOVEMENT.`, `OUR STORY ->`), 3-frame vertical editorial stack on the right, newsletter input, and minimal grounded footer links.

## 5. Refined Hero Product Selector Spec

- **Source of Truth:** Pull curated campaign garments from `StoreContext` (`db.products`, prioritizing flagship outerwear, heavy hoodies, and boxy tees) synchronized live with the hero 3D garment silhouette (`jacket` / `hoodie` / `tee`) and selected swatch tint.
- **Presentation:** Minimal obsidian glass selector (`bg-[#070B12]/72 border border-white/15`) on the desktop Hero right edge (`data-testid="hero-product-selector"`) featuring `01 / 04` step controls, compact studio thumbnail, `View Piece ->` link, colour swatches, and inline `+` size bag quick-add.
- **Phone Adaptation:** On screens `< lg`, render below the primary hero stage (`data-testid="hero-product-selector-mobile"`) with clear `>= 44px` tap targets and zero horizontal page overflow.

## 6. Phone-First Engineering & Performance Bar

- Zero horizontal scroll (`overflow-x: clip`, `100%` constrained flex/grid children) down to `360px` / `390px` viewports.
- Minimum `44x44px` tap targets on mobile buttons, size pills, drawer triggers, and close buttons.
- Gate hover zoom/cursor effects behind `@media (hover: hover) and (pointer: fine)` so touchscreens never suffer sticky hover states.
- Clear `100svh` hero sizing, `100dvh` drawers, `touch-action: manipulation`, and zero visual overlap between hero text, 3D artwork, and the product selector.
