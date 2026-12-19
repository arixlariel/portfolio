<div align="center">

<img src="public/thumbs/portfolio.webp" alt="Ariel Bustillo León — Studio Tactile Clay 3D Portfolio" width="100%" />

# Portfolio — Ariel Bustillo León (`@arixlariel`)

**Studio site in native WebGL2 (without Three.js) with an automated GitHub → Vercel pipeline**

[Español](README.md)

</div>

---

## Engineering decisions

| Problem | Implementation | Key file |
| :--- | :--- | :--- |
| **Lightweight interactive 3D** | Procedural SDF raymarching in **native WebGL2** (cel shading + Fresnel), capped DPR, pause on `document.hidden` and support for `prefers-reduced-motion` | [`ClayStage.astro`](src/features/webgl-clay/ClayStage.astro) |
| **Smooth physics across hardware** | Time-based exponential smoothing (`1 - exp(-k * dt)`), `getCoalescedEvents()` and top-layer promotion via `popover="manual"` over `<dialog>` | [`PsychedelicCursor.astro`](src/features/cursor/PsychedelicCursor.astro) |
| **Vercel without Chromium or Playwright** | GitHub Actions ([`sync-github.yml`](.github/workflows/sync-github.yml)) pre-generates EN/ES translations, `1280×720` WebP thumbnails and A4 PDFs (`cv-es.pdf` / `cv-en.pdf`). Vercel runs `build:vercel` in ~2 s | [`vercel.json`](vercel.json) |
| **Scroll color transitions with minimal repaints** | Shared progress (`window.__studioScroll` + `--quiet-progress` in CSS) and layered surfaces instead of animating `linear-gradient` | [`global.css`](src/styles/global.css) |
| **Editorial contact form with spam protection** | Native serverless function with the Resend API, automatic subject fallback, honeypot, rate limiting, CORS allowlist and automatic `mailto:` fallback | [`api/contact.ts`](api/contact.ts) |
| **Bilingual sync and a single source for the CV** | Live GitHub API repositories + EN/ES cache (`repo-translations.json`) and a unified CV (`cv.json`) for the site and A4 PDFs | [`src/utils/github.ts`](src/utils/github.ts) |

---

## Architecture

```mermaid
flowchart LR
  GH[GitHub API] --> CI[GitHub Actions]
  CV[cv.json] --> CI
  CI --> A[WebP · PDF · JSON]
  GH --> S[Astro SSG]
  CV --> S
  A --> S
  S --> V[Vercel CDN]
  V --> B[Browser · EN / ES]
  B --> G[WebGL2 · Canvas 2D]
  B --> F[POST /api/contact]
  F --> R[Resend]
```

---

## Features

- **`01 // PROJECTS`** — GitHub repositories sorted by descending `created_at`. *Knockout* cards push overlapping rows aside, show the full EN/ES description and link to the site or repository ([`WorksStage.astro`](src/features/works/WorksStage.astro)).
- **`02 // GOODIES`** — Infinite draggable ribbons and a kraft corkboard with a separate SVG mask revealing the 3D shader, plus experience and education notes ([`GoodiesSection.astro`](src/features/goodies/GoodiesSection.astro)).
- **`#contact`** — Dark finale in `Instrument Serif` with one-click email copy, a validated inline form, Resend integration and a direct CV download in the selected language ([`QuietContact.astro`](src/features/contact/QuietContact.astro)).

---

## Commands

```bash
npm run dev           # Local Astro development server
npm run check         # Strict type checking (astro sync && tsc --noEmit)
npm run build         # Full pipeline: GitHub sync + OG + Playwright thumbnails + Astro + A4 PDFs
npm run build:vercel  # Fast Vercel production build (without Chromium)
npm run test:e2e      # Playwright E2E suite (Desktop 1440×900, Mobile 390×844 and No-WebGL2 fallback)
```

---

## Environment variables (Vercel)

| Variable | Required | Purpose |
| :--- | :---: | :--- |
| `RESEND_API_KEY` | Yes | Send emails from `/api/contact` |
| `RESEND_FROM` | Recommended | Verified sender in Resend (default `Portfolio <onboarding@resend.dev>`) |
| `CONTACT_TO` | No | Destination inbox (default `arielbustilloleon@gmail.com`) |
| `CONTACT_REDIS_REST_URL` + `CONTACT_REDIS_REST_TOKEN` or `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` or `KV_REST_API_URL` + `KV_REST_API_TOKEN` | No | Upstash Redis shares the limit of 3 requests per IP every 15 minutes across instances. Missing configuration or failures leave the local limit active. |
| `GITHUB_TOKEN` | Recommended | Avoid GitHub API rate limits during Vercel builds |

---

## Quality Gates

Every `push` to `main` runs through [`ci.yml`](.github/workflows/ci.yml):
1. `npm run check` (`tsc --noEmit`).
2. Unit tests and Vercel build (`npm run test:unit`, `npm run build:vercel`).
3. `npm run test:e2e` on **Desktop**, **Mobile** and **without WebGL2**.

## Copyright

© 2026 Ariel Bustillo León. All rights reserved for the original work. Third-party materials retain their respective licenses. [LICENSE](LICENSE)
