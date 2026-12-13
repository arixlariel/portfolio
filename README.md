# Portfolio — Ariel Bustillo León (`@arixlariel`)

Portafolio interactivo de estudio construido con **Astro 5**, **Tailwind CSS 4**, **WebGL2** puro (sin librerías 3D externas) y **Vercel Serverless Functions**, sincronizado automáticamente con GitHub y desplegado en **Vercel** (`portfolio`).

## Dirección visual e interacciones
- **Tactile Clay Toon 3D (WebGL2):** esculturas 3D procedimentales cel-shaded con contornos Fresnel negros, reactivas al puntero, al scroll y al terremoto 3D de `Agitar caos` (`DPR ≤ 1.5`, pausa automática al ocultar pestaña y soporte para `prefers-reduced-motion`).
- **Gradiente de scroll disruptivo:** progresión cromática de alto contraste a lo largo de la página hasta fundirse suavemente a negro obsidiana en `#contact`.
- **Tarjeta Knockout de proyectos:** repositorios ordenados por fecha de creación en GitHub (`created_at` desc) y numerados de más reciente a más antiguo (`N → 01`), con expulsión lateral de filas solapadas, cierre al pulsar fuera / `Esc` / `← Volver` y **Vista previa interactiva 1:1** (`PreviewModal`).
- **Sección `02 // GOODIES`:** cintas cinéticas infinitas arrastrables + tablón kraft/corcho roto con agujeros SVG que dejan ver el fondo 3D real + notas de Experiencia y Educación ajustadas al contenido en **ES / EN** desde `src/data/cv.json`.
- **Contacto silencioso con envío real (`#contact` + `/api/contact`):** cierre nocturno en `Instrument Serif` con copia de correo en 1 clic y formulario editorial inline (correo, **asunto obligatorio** y mensaje) conectado a una función serverless de Vercel con **Resend** y respaldo automático `mailto:`.
- **Automatización en cada build:** genera `og.png`, `avatar.webp` y favicons, captura miniaturas WebP de los repositorios + `preview-manifest.json`, refresca la autocaptura del portfolio y genera los PDFs A4 doble cara `cv-es.pdf` y `cv-en.pdf`.

## Hosting en Vercel y variables de entorno
El proyecto está configurado para desplegarse en la raíz (`/`) en **Vercel** con el nombre `portfolio` (`vercel.json` + `api/contact.ts`):

| Variable en Vercel | Obligatoria | Descripción |
| :--- | :---: | :--- |
| `RESEND_API_KEY` | Sí | Clave de API de Resend para enviar mensajes desde `/api/contact`. |
| `RESEND_FROM` | Recomendada | Remitente verificado en Resend (p. ej. `Portfolio <contacto@tu-dominio.com>`). Por defecto usa `Portfolio <onboarding@resend.dev>`. |
| `CONTACT_TO` | No | Correo destino (por defecto `arielbustilloleon@gmail.com`). |
| `GITHUB_TOKEN` | Recomendada | Token solo-lectura de GitHub para evitar límites de tasa en el build de Vercel. |

## Comandos
```bash
npm run dev           # Servidor local de desarrollo
npm run check         # Comprobación rápida de tipos (astro sync && tsc --noEmit)
npm run build         # Pipeline completo (OG + thumbs Playwright + Astro + self-thumb + CV PDFs)
npm run build:vercel  # Build optimizado para Vercel (OG/avatar/favicons + Astro con assets versionados)
npm run test:e2e      # Suite Playwright E2E (Knockout, Goodies, Quiet Contact + form, ES/EN, CV y Preview 1:1)
```
