<div align="center">

<img src="public/thumbs/portfolio.webp" alt="Ariel Bustillo León — Studio Tactile Clay 3D Portfolio" width="100%" />

# Portfolio — Ariel Bustillo León (`@arixlariel`)

**Web de estudio en WebGL2 puro (sin Three.js) con pipeline automatizado GitHub → Vercel**

[![Live on Vercel](https://img.shields.io/badge/Live-arixlariel.vercel.app-111114?style=flat-square&logo=vercel)](https://arixlariel.vercel.app)
[![Astro 5](https://img.shields.io/badge/Astro-5-FF5D01?style=flat-square&logo=astro&logoColor=white)](https://astro.build)
[![WebGL2](https://img.shields.io/badge/WebGL2-Procedural%20SDF-1E4BFF?style=flat-square)](#decisiones-de-ingeniería)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](tsconfig.json)

</div>

---

## Decisiones de ingeniería

Este portfolio está diseñado como un sistema de producción con restricciones reales de rendimiento, despliegue sin navegador en Vercel y degradación progresiva:

| Problema | Solución implementada | Archivo clave |
| :--- | :--- | :--- |
| **3D interactivo sin cargar megabytes de runtime** | Raymarching SDF procedural en **WebGL2 puro** (cel-shading + Fresnel) con DPR acotado, pausa en `document.hidden` y soporte `prefers-reduced-motion` | [`ClayStage.astro`](src/features/webgl-clay/ClayStage.astro) |
| **Física fluida en CI / hardware modesto (2–3 fps)** | Suavizado exponencial dependiente de `dt` (`1 - exp(-k * dt)`), lectura de `getCoalescedEvents()` y promoción al *top-layer* vía `popover="manual"` sobre `<dialog>` | [`PsychedelicCursor.astro`](src/features/cursor/PsychedelicCursor.astro) |
| **Vercel sin librerías de Chromium ni Playwright** | GitHub Actions ([`sync-github.yml`](.github/workflows/sync-github.yml)) pre-genera traducciones EN/ES, miniaturas WebP `1280×720` y PDFs A4 (`cv-es.pdf` / `cv-en.pdf`); Vercel ejecuta `build:vercel` en ~2 s | [`vercel.json`](vercel.json) |
| **Transiciones cromáticas de scroll sin repaints caros** | Progreso continuo compartido (`window.__studioScroll` + `--quiet-progress` en CSS) y caras superpuestas en lugar de animar `linear-gradient` | [`global.css`](src/styles/global.css) |
| **Contacto editorial sin dependencias ni spam** | Serverless Function nativa con Resend API, asunto obligatorio, honeypot, rate limit, allowlist CORS y respaldo automático `mailto:` | [`api/contact.ts`](api/contact.ts) |
| **Sincronización bilingüe y CV como única fuente** | Repositorios en vivo desde GitHub API + caché EN/ES (`repo-translations.json`) y currículum unificado (`cv.json`) para web y PDFs A4 | [`src/utils/github.ts`](src/utils/github.ts) |

---

## Superficie funcional

- **`01 // PROYECTOS`** — Lista ordenada por `created_at` descendente en GitHub con tarjetas *Knockout* que expulsan filas solapadas, muestran la descripción completa en EN/ES y abren vista previa 1:1 o repositorio ([`WorksStage.astro`](src/features/works/WorksStage.astro)).
- **`02 // GOODIES`** — Cintas cinéticas infinitas arrastrables + tablón kraft/corcho con máscara SVG desacoplada que deja ver el shader 3D real y notas de Experiencia y Educación ([`QuickiesSection.astro`](src/features/quickies/QuickiesSection.astro)).
- **`#contact`** — Cierre nocturno en `Instrument Serif` con copia de correo en 1 clic, formulario inline validado y descarga directa de CV en Español o Inglés ([`QuietContact.astro`](src/features/contact/QuietContact.astro)).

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
| `RESEND_API_KEY` | Sí | Envío de correos desde `/api/contact`. |
| `RESEND_FROM` | Recomendada | Remitente verificado en Resend (por defecto `Portfolio <onboarding@resend.dev>`). |
| `CONTACT_TO` | No | Buzón destino (por defecto `arielbustilloleon@gmail.com`). |
| `GITHUB_TOKEN` | Recomendada | Evita límites de tasa de GitHub API durante el build en Vercel. |

---

## Quality Gates

Cada `push` a `main` pasa por [`ci.yml`](.github/workflows/ci.yml):
1. `npm run check` (`tsc --noEmit`).
2. `npm run build` completo (generación de OG, miniaturas WebP, sitio estático Astro 5 y PDFs A4).
3. `npm run test:e2e` en **Desktop**, **Mobile** y **modo sin WebGL2**.
