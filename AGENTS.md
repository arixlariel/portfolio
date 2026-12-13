# AGENTS.md — Portfolio (Studio Tactile Clay 3D)

## Stack
- **Framework:** Astro 5 (static output, root path `/` hosted on **Vercel** project `portfolio`, `vercel.json`)
- **API / Contact:** Vercel Serverless Function (`api/contact.ts`, zero external deps) calling Resend API with required `subject`, honeypot trap, rate limit, and CORS allowlist
- **Styling:** Tailwind CSS 4 (`@tailwindcss/vite`) + custom tactile clay tokens (`src/styles/global.css`)
- **3D / Graphics:** Pure WebGL2 procedural SDF raymarching shader (`src/features/webgl-clay/ClayStage.astro`, zero external 3D libs, DPR capped at `1.5`, pauses on `document.hidden`, respects `prefers-reduced-motion`)
- **Data & Assets:** Live GitHub API sync (`src/utils/github.ts`), CV SSOT (`src/data/cv.json`), Playwright automated repo thumbnails + 1:1 embed probe (`scripts/generate-repo-thumbs.mjs`), Satori/Resvg OG card (`scripts/generate-og-images.mjs`), automated 2-page A4 ES/EN CV PDFs (`scripts/generate-cv-pdfs.mjs`)

## Commands
- `npm run dev` — Local Astro dev server
- `npm run check` — Fast TypeScript check (`astro sync && tsc --noEmit`)
- `npm run build` — Full production pipeline (OG + avatar/favicons -> repo thumbs + preview manifest -> `astro build` -> self thumb -> ES/EN CV PDFs)
- `npm run build:vercel` — Vercel build command (`generate-og-images` + `astro build`, reusing tracked `public/thumbs/*.webp` and `public/cv-*.pdf` without Chromium)
- `npm run test:e2e` (alias `npm run test:previews`) — Playwright E2E suite verifying Knockout Card, Quickies, Quiet Contact + form validation/submission, ES/EN i18n, CV Dialog, and 1:1 PreviewModal across Desktop, Adaptive Fit (DR8P), and Mobile

## Feature Map
- `webgl-clay` → `src/features/webgl-clay/ClayStage.astro` → Scroll page top-to-bottom to observe disruptive multi-stop gradient + 3D sculpture color morph, `uQuake` 3D tremor + chromatic burst on `studio:chaos-quake` (`canvas.dataset.quake`), smooth interpolated `--accent`, continuous `--quiet-progress` (`0..1`), shared `window.__studioScroll` (`scroll`, `dark`, `vel`, `quake`), dynamic `theme-color`, and fade-to-black (`uDark`) at `#contact`
- `cursor` → `src/features/cursor/PsychedelicCursor.astro` → Desktop-only (`pointer: fine`, respects `prefers-reduced-motion`) Canvas 2D psychedelic alien orbiting the pointer (blinking at rest), using a unified 2D SDF collision engine over real buttons AND all 4 viewport borders (ignoring `.clay-row`/`[data-work-row]` project rows, cards, and `#contact`/footer) with fixed physical clearance + loop-free `orbit`/`perched` state machine (`dataset.bounceCount`), Super-Star (rapid multi-click) & Dizzy-Spiral (mouse shake) emotes, and smooth scroll + `#contact` quiet color fade
- `hud` → `src/features/hud/StudioHud.astro` → Fixed corner HUD with Y2K liquid-chrome glass + glitter asymmetric `arixlariel` badge that cross-fades continuously to obsidian glass via `--quiet-progress`, 40px `ES / EN` dual-color switch (`ES` `#FFD600` / `EN` `#1E4BFF`), and aligned `CV` trigger
- `hero` → `src/features/hero/HeroSection.astro` → Full-viewport widescreen hero wired to live GitHub profile + ES/EN copy
- `works` → `src/features/works/WorksStage.astro` → Widescreen GitHub project list sorted by GitHub `created_at` desc (`src/utils/github.ts`) and numbered newest-first (`N`→`01`) matching the pinboard; click any row to slide Knockout Card in from right, eject overlapping rows left (re-layouts on resize), dismiss on outside click / `Escape` / `← Volver`, and open 1:1 `PreviewModal` or external links
- `quickies` → `src/features/quickies/QuickiesSection.astro` → `02 // GOODIES` chaotic zine collage + dual gapless infinite draggable/scrubbable kinetic highlight ribbons + extreme `Agitar caos` quake + broken kraft/cork pinboard with decoupled SVG `<mask>` cutouts revealing the live 3D background + content-fitted (`align-items: flex-start`) Experience & Education (`Educación`) notes numbered newest-first (`05`→`01`)
- `contact` → `src/features/contact/QuietContact.astro` + `api/contact.ts` → Quiet nocturnal `#contact` section with `Instrument Serif` ("Menos ruido, más producto" / "Less noise, more product"), 1-click email copy + toast, minimalist inline email form (email, **required subject**, message, honeypot, `:user-invalid` + live `aria-invalid`/`aria-describedby` sync) posting to `/api/contact` (Vercel + Resend) with automatic `mailto:` fallback, links, CV PDF download, and yearless signature (`ARIEL BUSTILLO LEÓN`)
- `cv-dialog` → `src/features/cv-dialog/CvDialog.astro` → Native `<dialog closedby="any">` complete CV dossier with Safari light-dismiss fallback (`src/utils/dialog.ts`), PDF download, and print trigger
- `i18n` → `src/features/i18n/studio-i18n.ts` → ES/EN dictionary and DOM translator (`data-i18n`, `data-i18n-aria`, `data-i18n-title`, `data-i18n-placeholder`) persisted via `localStorage` and `?lang=es|en`
- `preview-modal` → `src/components/PreviewModal.astro` → Native `<dialog>` 1:1 interactive iframe preview with Desktop/Mobile 390px frame, adaptive min-height fit, reload, and offline fallback
- `print-cv` → `src/components/PrintCv.astro` → 2-page A4 print layout powering `scripts/generate-cv-pdfs.mjs` (`public/cv-es.pdf`, `public/cv-en.pdf`)

## Learned Rules
- Place `data-i18n` on leaf text elements (never on containers with decorative SVG/span children) because `applyStudioLang` updates `el.textContent`.
- Keep continuous scroll/quiet progress shared via `window.__studioScroll` (`ClayStage.astro`) so canvas effects interpolate smoothly without discrete theme jumps.
- Keep progressive gradient interpolation tokens (`--in-oklab` / `--in-oklch` via `@supports`) in `src/styles/global.css` for safe modern gradient interpolation.
- Never animate `linear-gradient` directly for smooth theme cross-fades; layer day/night faces and drive opacity + `color-mix()` via continuous `--quiet-progress`.
- For infinite draggable ribbons, clone groups dynamically past `2.2 × viewport + groupW` and wrap offset modulo `groupW` inside `[-groupW, 0)` so zero end-of-line gaps can ever appear.
- Keep `LIGHTHOUSE_STRICT=1` (100/100 all 4 categories on Mobile & Desktop): avoid low-opacity ink (`< 4.5:1` contrast) on pastel notes (`#3A3A46`) and dark contact labels/placeholders, and load Google Fonts non-blocking (`rel="preload" as="style"`).
- Use `dt`-based exponential smoothing (`1 - Math.exp(-k * dt)`) instead of fixed per-frame lerp factors: GitHub Actions Linux runners render the 1440×900 WebGL2 SDF shader via CPU SwiftShader at ~2–3 fps.
- In Playwright E2E (`scripts/verify-previews.mjs`): always pass 3 args to `page.waitForFunction(fn, undefined, { timeout })`; avoid fixed `waitForTimeout()` for animated state; dispatch tight-window gestures in-page on `document.body`.
- Mirror gesture/emote state (`canvas.dataset.specialMode`) synchronously inside input listeners and read `e.getCoalescedEvents()` in `pointermove`.
- Decouple cursor collision physical clearance from transient visual inflation and use an `orbit`/`perched` state machine with unified button + viewport-edge SDF so the alien never enters self-sustaining bounce loops.
- For masked/broken board shapes (`mask-image: url(#...)`), place the masked slab and `vector-effect="non-scaling-stroke"` rim SVG on a decoupled background layer (`z-index: 0`, tape at `z-index: 1`) behind unmasked content (`z-index: 2`).
- Vercel build containers lack Chromium/Playwright system libraries: keep `public/thumbs/*.webp` and `public/cv-*.pdf` tracked in Git and run `npm run build:vercel` (`generate-og-images` + `astro build`) in `vercel.json`, while local & CI `npm run build` refreshes all Playwright thumbnails and CV PDFs.
- Always resolve `SITE_URL` from `SITE_URL` → `VERCEL_PROJECT_PRODUCTION_URL` → fallback so canonical URLs, OG cards, sitemap, robots.txt, and CV links automatically match the live Vercel domain (`https://arixlariel.vercel.app`).
- Promote `#psychedelic-cursor` via `popover="manual"` (`showPopover()` re-triggered on `<dialog[open]>`) so the alien stays in the top-layer above `CvDialog` and `PreviewModal`.
- Cache `:root` CSS variables (`--accent`, `--quiet-progress`) and `ResizeObserver` layout metrics in `ClayStage.astro`, cap WebGL2 DPR at `1.0`, and avoid triple raymarching on normal scroll to prevent 60fps style recalculation/layout thrashing.
- Keep `cleanUrls: true` (without `trailingSlash: true`) and `"regions": ["cdg1"]` in `vercel.json` (aligned with `trailingSlash: 'ignore'` and `compressHTML: true` in `astro.config.mjs`) so `/api/contact` never triggers a `308` redirect and runs in Western Europe; keep `public/preview-manifest.json` synced with `src/data/preview-manifest.json`.
