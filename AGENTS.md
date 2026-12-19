# AGENTS.md — Portfolio (Studio Tactile Clay 3D)

## Stack
- **Framework:** Astro 5 (static output, root path `/` hosted on **Vercel** project `portfolio`, `vercel.json`)
- **API / Contact:** Vercel Serverless Function (`api/contact.ts`, zero external deps) calling Resend API with optional `subject`, honeypot trap, rate limit, and CORS allowlist
- **Styling:** Tailwind CSS 4 (`@tailwindcss/vite`) + custom tactile clay tokens (`src/styles/global.css`)
- **3D / Graphics:** Pure WebGL2 procedural SDF raymarching shader (`src/features/webgl-clay/ClayStage.astro`, zero external 3D libs, DPR capped at `1.5`, pauses on `document.hidden`, respects `prefers-reduced-motion`)
- **Data & Assets:** Live GitHub API sync (`src/utils/github.ts`), EN/ES repo description cache (`src/data/repo-translations.json`, `scripts/sync-repo-translations.mjs`, `.github/workflows/sync-github.yml`), CV SSOT (`src/data/cv.json`), Playwright automated repo thumbnails + 1:1 embed probe (`scripts/generate-repo-thumbs.mjs`), Satori/Resvg OG card (`scripts/generate-og-images.mjs`), automated 2-page A4 ES/EN CV PDFs (`scripts/generate-cv-pdfs.mjs`)

## Commands
- `npm run dev` — Local Astro dev server
- `npm run check` — Fast TypeScript check (`astro sync && tsc --noEmit`)
- `npm run build` — Full production pipeline (OG + avatar/favicons -> repo thumbs + preview manifest -> `astro build` -> self thumb -> ES/EN CV PDFs)
- `npm run build:vercel` — Vercel build command (`generate-og-images` + `astro build`, reusing tracked `public/thumbs/*.webp` and `public/cv-*.pdf` without Chromium)
- `npm run test:unit` — cursor physics, localized excerpts, subject generation, rate limits and API validation.
- `npm run test:e2e` (alias `npm run test:previews`) — Playwright E2E suite verifying Knockout Card (`Web ↗`), Goodies, Quiet Contact + form validation/submission, EN/ES i18n, and CV download links across Desktop and Mobile

## Feature Map
- `webgl-clay` → `src/features/webgl-clay/ClayStage.astro` → Scroll page top-to-bottom to observe disruptive multi-stop gradient + 3D sculpture color morph, `uQuake` 3D tremor + chromatic burst on `studio:chaos-quake` (`canvas.dataset.quake`), smooth interpolated `--accent`, continuous `--quiet-progress` (`0..1`), shared `window.__studioScroll` (`scroll`, `dark`, `vel`, `quake`), dynamic `theme-color`, and fade-to-black (`uDark`) at `#contact`
- `cursor` → `src/features/cursor/PsychedelicCursor.astro` → Desktop-only (`pointer: fine`, respects `prefers-reduced-motion`) Canvas 2D psychedelic alien orbiting the pointer (blinking at rest), with 2D SDF collision over all 4 viewport borders (button collision disabled), loop-free `orbit`/`perched` state machine (`dataset.bounceCount`), organic window-exit roaming, Super-Star (rapid multi-click) & Dizzy-Spiral (mouse shake) emotes, and smooth scroll + `#contact` quiet color fade
- `hud` → `src/features/hud/StudioHud.astro` → Fixed corner HUD with Y2K liquid-chrome glass + glitter asymmetric `arixlariel` badge that cross-fades continuously to obsidian glass via `--quiet-progress`, and 40px `EN / ES` dual-color switch (`EN` `#1E4BFF` default / `ES` `#FFD600`)
- `hero` → `src/features/hero/HeroSection.astro` → Full-viewport widescreen hero wired to live GitHub profile + EN/ES copy
- `works` → `src/features/works/WorksStage.astro` → Widescreen GitHub project list sorted by GitHub `created_at` desc (`src/utils/github.ts`) and numbered newest-first (`N`→`01`) matching the pinboard; magnetic `01 // PROJECTS` tag (`[data-magnetic]`); click any row to slide Knockout Card in from right centered between upper/lower non-knocked rows, eject overlapping rows left (re-layouts on resize), dismiss on outside click / `Escape` / `← Back`, and open external `Web ↗` / `Repository ↗` links
- `goodies` → `src/features/goodies/GoodiesSection.astro` → `02 // GOODIES` chaotic zine collage + dual gapless infinite draggable/scrubbable kinetic highlight ribbons + extreme `Agitar caos` quake + broken kraft/cork pinboard with decoupled SVG `<mask>` cutouts revealing the live 3D background + content-fitted (`align-items: flex-start`) Experience & Education (`Educación`) notes numbered newest-first (`05`→`01`)
- `contact` → `QuietContact.astro` and `api/contact.ts` share `subject.ts` category generation for empty subjects. Local throttling is always active. Optional Upstash REST counters use expiring HMAC keys. Keep URL/token pairs together in priority order (`CONTACT_REDIS_REST_*`, `UPSTASH_REDIS_REST_*`, Vercel `KV_REST_API_*`).
- `i18n` → `src/pages/[...lang].astro` builds English at `/` and Spanish at `/es/` with the same repository snapshot. Render localized HTML, canonical, hreflang, schema, sitemap and CV links at build time. Ignore deprecated `?lang=` parameters. Keep both page structures aligned for `switch.ts`, which patches localized nodes in place and preserves form values and scroll.
- `print-cv` → `src/components/PrintCv.astro` → 2-page grayscale editorial A4 layout with monochrome images and selectable text powering `scripts/generate-cv-pdfs.mjs` (`public/cv-es.pdf`, `public/cv-en.pdf`)

## Design Direction & Human Preferences
- **Aesthetic ("Studio Tactile Clay 3D"):** Warm cream canvas (`#FAF9F5`) + solid off-white surfaces (`#FFFDF7`), deep ink (`#111114`), `3px` borders with `6px` hard offset shadows, and bold pop accents (`#FFD600`, `#1E4BFF`, `#FF3D7F`, `#FF6B7A`).
- **Typography:** `Syne` (display), `Space Grotesk` (body), `Instrument Serif` (quiet editorial finale), `JetBrains Mono` (metadata/indices). Ensure `clamp()` minimums never overflow narrow mobile viewports.
- **Arc & Motion:** Playful, tactile chaos upfront (magnetic tags, infinite ribbons, quake, orbiting alien mascot) fading continuously (`--quiet-progress` / `uDark`) into a serene nocturnal `#contact` section. Prefer pure WebGL2/Canvas 2D over heavy external 3D libs, using `dt`-based smoothing and respecting `prefers-reduced-motion`.
- **Copy & Tone (EN/ES):** Bilingual parity (`EN` default, `ES` faithful natural copy with **no `¡`**). Short row summaries without trailing periods. Full project descriptions end in one period and language badges omit percentages; profile/about bio keeps a trailing period; yearless signature (`ARIEL BUSTILLO LEÓN`).
- **Ordering & Previews:** Projects and Experience/Education notes numbered newest-first (`N`→`01`), with deterministic `repos-cache.json` fallback. Repo previews are unframed, crisp HiDPI `1280×720` (`?v=2` cache-busted) and OG cards fit the complete hero within 1200×630.
- **Quality Bar:** `LIGHTHOUSE_STRICT=1` (100/100 across all 4 categories), zero-dependency serverless `/api/contact` with `mailto:` fallback, and tracked static artifacts for fast `build:vercel` deploys.


## Learned Rules
- Share the cursor and shader state through the typed `Window.__studioScroll` contract in `src/features/studio-state.ts`. Keep collision calculations independent of canvas rendering.
- Keep continuous scroll/quiet progress shared via `window.__studioScroll` (`ClayStage.astro`) so canvas effects interpolate smoothly without discrete theme jumps.
- Keep progressive gradient interpolation tokens (`--in-oklab` / `--in-oklch` via `@supports`) in `src/styles/global.css` for safe modern gradient interpolation.
- Never animate `linear-gradient` directly for smooth theme cross-fades; layer day/night faces and drive opacity + `color-mix()` via continuous `--quiet-progress`.
- For infinite draggable ribbons, clone groups dynamically past `2.2 × viewport + groupW` and wrap offset modulo `groupW` inside `[-groupW, 0)` so zero end-of-line gaps can ever appear.
- Keep `LIGHTHOUSE_STRICT=1` (100/100 all 4 categories on Mobile & Desktop): avoid low-opacity ink (`< 4.5:1` contrast) on pastel notes (`#3A3A46`) and dark contact labels/placeholders, and load Google Fonts non-blocking (`rel="preload" as="style"`).
- Use `dt`-based exponential smoothing (`1 - Math.exp(-k * dt)`) instead of fixed per-frame lerp factors: GitHub Actions Linux runners render the 1440×900 WebGL2 SDF shader via CPU SwiftShader at ~2–3 fps.
- In Playwright E2E (`scripts/verify-previews.mjs`): always pass 3 args to `page.waitForFunction(fn, undefined, { timeout })` with `10–15s` CI margins, read transient UI state (e.g. timed `#studio-toast.is-visible` alongside `data-state`) atomically inside the same `waitForFunction`, avoid fixed `waitForTimeout()` for animated state, and dispatch tight-window gestures in-page on `document.body`.
- Mirror gesture/emote state (`canvas.dataset.specialMode`) synchronously inside input listeners and read `e.getCoalescedEvents()` in `pointermove`.
- Decouple cursor collision physical clearance from transient visual inflation and keep `PsychedelicCursor.astro` collision scoped strictly to viewport borders (no button obstacle SDF) so hover interactions stay responsive without jitter or trapping.
- For masked/broken board shapes (`mask-image: url(#...)`), place the masked slab and `vector-effect="non-scaling-stroke"` rim SVG on a decoupled background layer (`z-index: 0`, tape at `z-index: 1`) behind unmasked content (`z-index: 2`).
- Vercel build containers lack Chromium/Playwright system libraries: keep `public/thumbs/*.webp` and `public/cv-*.pdf` tracked in Git and run `npm run build:vercel` (`generate-og-images` + `astro build`) in `vercel.json`, while local & CI `npm run build` refreshes all Playwright thumbnails and CV PDFs.
- Always resolve `SITE_URL` from `SITE_URL` → `VERCEL_PROJECT_PRODUCTION_URL` → fallback so canonical URLs, OG cards, sitemap, robots.txt, and CV links automatically match the live Vercel domain (`https://arixlariel.vercel.app`).
- Promote `#psychedelic-cursor` via `popover="manual"` (`showPopover()` re-triggered on `<dialog[open]>`) so the alien stays in the top-layer above `CvDialog`.
- Cache `:root` CSS variables (`--accent`, `--quiet-progress`) and `ResizeObserver` layout metrics in `ClayStage.astro`, cap WebGL2 DPR at `1.0`, and avoid triple raymarching on normal scroll to prevent 60fps style recalculation/layout thrashing.
- Capture repo preview screenshots in `scripts/generate-repo-thumbs.mjs` at `deviceScaleFactor: 2` and downscale via Lanczos3 to `1280×720` (`quality: 88`) for crisp HiDPI rendering in Knockout Card.
- Use `projectSummary` for `.row-summary` at every width. Center the card on open while keeping Back and the visible section heading clear of the HUD. Make knocked rows inert until restored. Reserve full descriptions for `#ko-desc`. Neither text may use `-webkit-line-clamp` (and Spanish copy must avoid `¡`).
- Root `legacy-v2.html` preserves the self-contained pre-Studio (`7ee20b1`) site with live GitHub API repo refresh without publishing to `dist/`.
- `PsychedelicCursor.astro` publishes `alienSuper` & `alienDizzy` (`0..1`) via `window.__studioScroll` to `ClayStage.astro` (`uAlienSuper`, `uAlienDizzy`), and `WorksStage.astro` guards `#hover-preview` while `.knockout-card.is-closing` (`0.24s`).

- Run `npm run build:cv` for two-page A4 ES/EN exports. Changes to CV inputs on main trigger the same task. Let project text determine row height and fit thumbnails inside it. Export requires printable margins and visible GitHub pinned projects on page two. If the profile lookup fails, rebuild with GitHub access before regenerating PDFs.
- Keep Chaos cleanup tied to Animation.finished for the current run. A fixed timer cuts off staggered HUD and card animations.
