<div align="center">

<img src="public/thumbs/portfolio.webp" alt="Ariel Bustillo León — Studio Tactile Clay 3D Portfolio" width="100%" />

# Portfolio — Ariel Bustillo León (`@arixlariel`)

**Web de estudio en WebGL2 puro (sin Three.js) con pipeline automatizado GitHub → Vercel**

[English](README.en.md)

</div>

---

## Decisiones e ingeniería

| Problema | Solución implementada | Archivo clave |
| :--- | :--- | :--- |
| **3D interactivo sin sobrecarga en runtime** | Raymarching SDF procedural en **WebGL2 puro** (cel-shading + Fresnel) con DPR acotado, pausa en `document.hidden` y soporte `prefers-reduced-motion` | [`ClayStage.astro`](src/features/webgl-clay/ClayStage.astro) |
| **Física fluida según hardware** | Suavizado exponencial dependiente de `dt` (`1 - exp(-k * dt)`), lectura de `getCoalescedEvents()` y promoción al *top-layer* vía `popover="manual"` sobre `<dialog>` | [`PsychedelicCursor.astro`](src/features/cursor/PsychedelicCursor.astro) |
| **Vercel sin Chromium ni Playwright** | GitHub Actions ([`sync-github.yml`](.github/workflows/sync-github.yml)) pre-genera traducciones EN/ES, miniaturas WebP `1280×720` y PDFs A4 (`cv-es.pdf` / `cv-en.pdf`); Vercel ejecuta `build:vercel` en ~2 s | [`vercel.json`](vercel.json) |
| **Transiciones cromáticas de scroll sin repaints caros** | Progreso continuo compartido (`window.__studioScroll` + `--quiet-progress` en CSS) y caras superpuestas en lugar de animar `linear-gradient` | [`global.css`](src/styles/global.css) |
| **Contacto editorial sin dependencias ni spam** | Serverless Function nativa con Resend API, asunto opcional, honeypot, rate limit, allowlist CORS y respaldo automático `mailto:` | [`api/contact.ts`](api/contact.ts) |
| **Sincronización bilingüe y CV como única fuente** | Repositorios en vivo desde GitHub API + caché EN/ES (`repo-translations.json`) y currículum unificado (`cv.json`) para web y PDFs A4 | [`src/utils/github.ts`](src/utils/github.ts) |

---

## Arquitectura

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

## Superficie funcional

- **`01 // PROYECTOS`** — Lista ordenada por `created_at` descendente en GitHub con tarjetas *Knockout* que expulsan filas solapadas, muestran la descripción completa en EN/ES y conducen a la web o repositorio ([`WorksStage.astro`](src/features/works/WorksStage.astro)).
- **`02 // GOODIES`** — Cintas cinéticas infinitas arrastrables + tablón kraft/corcho con máscara SVG desacoplada que deja ver el shader 3D con notas de Experiencia y Educación ([`GoodiesSection.astro`](src/features/goodies/GoodiesSection.astro)).
- **`#contact`** — Cierre nocturno en `Instrument Serif` con copia de correo en 1 clic, formulario inline validado, integración con Resend y descarga directa de CV en Español o Inglés según selector ([`QuietContact.astro`](src/features/contact/QuietContact.astro)).

---

## Comandos

```bash
npm run dev           # Servidor local de desarrollo Astro
npm run check         # Verificación estricta de tipos (astro sync && tsc --noEmit)
npm run build         # Pipeline completo: sync GitHub + OG + thumbs Playwright + Astro + PDFs A4
npm run build:vercel  # Build rápido para producción en Vercel (sin Chromium)
npm run test:e2e      # Suite Playwright E2E (Desktop 1440×900, Mobile 390×844 y Fallback No-WebGL2)
```

---

## Variables de entorno (Vercel)

| Variable | Obligatoria | Propósito |
| :--- | :---: | :--- |
| `RESEND_API_KEY` | Sí | Envío de correos desde `/api/contact` |
| `RESEND_FROM` | Recomendada | Remitente verificado en Resend (por defecto, `Portfolio <onboarding@resend.dev>`) |
| `CONTACT_TO` | No | Buzón destino (por defecto `arielbustilloleon@gmail.com`) |
| `CONTACT_REDIS_REST_URL` + `CONTACT_REDIS_REST_TOKEN` o `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` o `KV_REST_API_URL` + `KV_REST_API_TOKEN` | No | Upstash Redis comparte el límite de 3 solicitudes por IP cada 15 minutos entre instancias. Sin ambas variables o ante fallos se mantiene el límite local. |
| `GITHUB_TOKEN` | Recomendada | Evita límites de tasa de GitHub API durante el build en Vercel |

---

## Quality Gates

Cada `push` a `main` pasa por [`ci.yml`](.github/workflows/ci.yml):
1. `npm run check` (`tsc --noEmit`).
2. Pruebas unitarias y compilación para Vercel (`npm run test:unit`, `npm run build:vercel`).
3. `npm run test:e2e` en **Desktop**, **Mobile** y **modo sin WebGL2**.

## Derechos de autor

© 2026 Ariel Bustillo León. Todos los derechos reservados sobre la obra original. Los materiales de terceros conservan sus respectivas licencias. [LICENSE](LICENSE)
