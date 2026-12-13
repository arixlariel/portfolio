# Portfolio — Ariel Bustillo León (`@arixlariel`)

Portafolio interactivo de estudio construido con **Astro 5**, **Tailwind CSS 4** y **WebGL2** puro (sin librerías 3D externas), sincronizado automáticamente con GitHub.

## Dirección visual e interacciones
- **Tactile Clay Toon 3D (WebGL2):** esculturas 3D procedimentales cel-shaded con contornos Fresnel negros, reactivas al puntero y al scroll (`DPR ≤ 1.5`, pausa automática al ocultar pestaña y soporte para `prefers-reduced-motion`).
- **Gradiente de scroll disruptivo:** progresión cromática de alto contraste a lo largo de la página (amarillo solar → lima eléctrico → cian/periwinkle → magenta/mandarina → fundido a negro obsidiana).
- **Tarjeta Knockout de proyectos:** al pulsar cualquier repositorio, la ficha completa entra desde la derecha, calcula su altura real y expulsa hacia la izquierda las filas que se solapan, con botón `← Volver` (o `Esc`) y acceso a **Vista previa interactiva 1:1** (`PreviewModal`).
- **Sección Quickies:** tablero widescreen que condensa toda la información del perfil (bio, 14 competencias, 3 idiomas, experiencia y educación) sincronizado desde `src/data/cv.json` en **ES / EN**.
- **Cierre silencioso en negro:** al llegar a `#contact`, la escena WebGL2 se funde a negro obsidiana, el HUD pasa a monocromo y la tipografía transiciona a blanco en `Instrument Serif` con copia de correo en 1 clic.
- **Automatización en cada build:** genera `og.png`, `avatar.webp` y favicons, captura miniaturas WebP de todos los repositorios + `preview-manifest.json`, refresca la autocaptura del portfolio y genera los PDFs A4 doble cara `cv-es.pdf` y `cv-en.pdf`.

## Comandos
```bash
npm run dev        # Servidor local de desarrollo
npm run check      # Comprobación rápida de tipos (tsc --noEmit)
npm run build      # Pipeline completo de producción (OG + thumbs + Astro + self-thumb + CV PDFs)
npm run test:e2e   # Suite Playwright E2E (Knockout, Quickies, Quiet Contact, ES/EN, CV Dialog y Preview 1:1)
```
