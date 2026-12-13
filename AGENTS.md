# AGENTS.md — Portfolio (Studio Tactile Clay 3D)

## Stack
- **Framework:** Astro 5 (static output, base path `/portfolio`)
- **Styling:** Tailwind CSS 4 (`@tailwindcss/vite`) + custom tactile clay tokens (`src/styles/global.css`)
- **3D / Graphics:** Pure WebGL2 procedural SDF raymarching shader (`src/features/webgl-clay/ClayStage.astro`, zero external 3D libs, DPR capped at `1.5`, pauses on `document.hidden`, respects `prefers-reduced-motion`)
- **Data & Assets:** Live GitHub API sync (`src/utils/github.ts`), CV SSOT (`src/data/cv.json`), Playwright automated repo thumbnails + 1:1 embed probe (`scripts/generate-repo-thumbs.mjs`), Satori/Resvg OG card (`scripts/generate-og-images.mjs`), automated 2-page A4 ES/EN CV PDFs (`scripts/generate-cv-pdfs.mjs`)

## Commands
- `npm run dev` — Local Astro dev server
- `npm run check` — Fast TypeScript check (`tsc --noEmit`)
- `npm run build` — Full production pipeline (OG + avatar/favicons -> repo thumbs + preview manifest -> `astro build` -> self thumb -> ES/EN CV PDFs)
- `npm run test:e2e` (alias `npm run test:previews`) — Playwright E2E suite verifying Knockout Card, Quickies, Quiet Contact, ES/EN i18n, CV Dialog, and 1:1 PreviewModal across Desktop, Adaptive Fit (DR8P), and Mobile

## Feature Map
- `webgl-clay` → `src/features/webgl-clay/ClayStage.astro` → Scroll page top-to-bottom to observe disruptive multi-stop gradient + 3D sculpture color morph, smooth interpolated `--accent`, continuous `--quiet-progress` (`0..1`), shared `window.__studioScroll` (`scroll`, `dark`, `vel`), dynamic `theme-color`, and fade-to-black (`uDark`) at `#contact`
- `cursor` → `src/features/cursor/PsychedelicCursor.astro` → Desktop-only (`pointer: fine`, respects `prefers-reduced-motion`) Canvas 2D psychedelic alien orbiting the pointer (blinking at rest), bouncing once to reverse orbit on real button contact only (ignores cards & `#contact`/footer), tangent-wrapping around chained buttons, triggering Super-Star (rapid multi-click) & Dizzy-Spiral (mouse shake) emotes, and smoothly interpolating every color channel with scroll + `#contact` quiet fade
- `hud` → `src/features/hud/StudioHud.astro` → Fixed corner HUD with Y2K liquid-chrome glass + glitter asymmetric `arixlariel` badge that cross-fades continuously to obsidian glass via `--quiet-progress`, 40px `ES / EN` dual-color switch (`ES` `#FFD600` / `EN` `#1E4BFF`), and aligned `CV` trigger
- `hero` → `src/features/hero/HeroSection.astro` → Full-viewport widescreen hero wired to live GitHub profile + ES/EN copy
- `works` → `src/features/works/WorksStage.astro` → Widescreen GitHub project list; click any row to slide Knockout Card in from right, eject overlapping rows left (re-layouts on resize), and open 1:1 `PreviewModal` or external links
- `quickies` → `src/features/quickies/QuickiesSection.astro` → `02 // GOODIES` chaotic zine collage + dual gapless infinite draggable/scrubbable kinetic highlight ribbons (pointer capture + inertia + arrow keys + pause toggle) + extreme `Agitar caos` quake (flings cards, shakes HUD header buttons, hyper-boosts ribbons) + tactile kraft/cork pinboard holding pushpin-hung container-adaptive Experience & Education (`Educación`) notes numbered newest-first (`05`→`01`) (`src/data/cv.json`: profile, 14 highlights, 3 languages, 5 experience, 5 education)
- `contact` → `src/features/contact/QuietContact.astro` → Quiet nocturnal `#contact` section with `Instrument Serif`, 1-click email copy + toast, links, and CV PDF download
- `cv-dialog` → `src/features/cv-dialog/CvDialog.astro` → Native `<dialog closedby="any">` complete CV dossier (profile, 14 highlights, experience, education, languages) with Safari light-dismiss fallback (`src/utils/dialog.ts`), PDF download, and print trigger
- `i18n` → `src/features/i18n/studio-i18n.ts` → ES/EN dictionary and DOM translator persisted via `localStorage` and `?lang=es|en`
- `preview-modal` → `src/components/PreviewModal.astro` → Native `<dialog>` 1:1 interactive iframe preview with Desktop/Mobile 390px frame, adaptive min-height fit, reload, and offline fallback
- `print-cv` → `src/components/PrintCv.astro` → 2-page A4 print layout powering `scripts/generate-cv-pdfs.mjs` (`public/cv-es.pdf`, `public/cv-en.pdf`)

## Learned Rules
- Place `data-i18n` on leaf text elements (never on containers with decorative SVG/span children) because `applyStudioLang` updates `el.textContent`.
- Keep continuous scroll/quiet progress shared via `window.__studioScroll` (`ClayStage.astro`) so canvas effects interpolate smoothly without discrete theme jumps.
- Keep progressive gradient interpolation tokens (`--in-oklab` / `--in-oklch` via `@supports`) in `src/styles/global.css` for safe modern gradient interpolation.
- Never animate `linear-gradient` directly for smooth theme cross-fades; layer day/night faces and drive opacity + `color-mix()` via continuous `--quiet-progress`.
- For infinite draggable ribbons, clone groups dynamically past `2.2 × viewport + groupW` and wrap offset modulo `groupW` inside `[-groupW, 0)` so zero end-of-line gaps can ever appear.
- Keep `LIGHTHOUSE_STRICT=1` (100/100 all 4 categories on Mobile & Desktop): avoid low-opacity ink (`< 4.5:1` contrast) on pastel notes (use `#3A3A46`) and load Google Fonts non-blocking (`rel="preload" as="style"`).
- Use `dt`-based exponential smoothing (`1 - Math.exp(-k * dt)`) instead of fixed per-frame lerp factors: GitHub Actions Linux runners render the 1440×900 WebGL2 SDF shader via CPU SwiftShader at ~2–3 fps (~350ms/frame).
- In Playwright E2E (`scripts/verify-previews.mjs`): always pass 3 args to `page.waitForFunction(fn, undefined, { timeout })` (2nd arg is `arg`, not `options`); avoid fixed `waitForTimeout()` for animated state; for tight-window gesture bursts (e.g. mouse-shake `dizzy`), dispatch `PointerEvent`s on `document.body` (never `window`, so `e.target.closest()` works) via `page.evaluate(...)` instead of looping CDP `page.mouse.move(...)`.
- Mirror gesture/emote state (`canvas.dataset.specialMode`) synchronously inside input listeners (not only inside `rAF`) and read `e.getCoalescedEvents()` in `pointermove` so slow devices never miss fast input reversals.
- Never claim deploy succeeded from `git push` alone: always confirm all 3 GitHub Actions jobs (`Build`, `Deploy to GitHub Pages`, `Lighthouse Audit` 100/100 — falling back to public Actions HTML if anonymous GitHub API hits 60 req/hr rate limit) AND verify `data-built-sha` + key DOM markers on live `https://arixlariel.github.io/portfolio/`.
