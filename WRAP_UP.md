# Wrap-Up Report — Portfolio (`arixlariel`)

Fecha: 2026-12-14  
Rama: `main`

---

## 1. Elecciones de Diseño y UX Implementadas

1. **Tipografía de contacto aún más grande (`src/features/contact/QuietContact.astro`)**
   - Elevado `.quiet-statement` de `clamp(2.45rem, 5.3vw, 5.1rem)` a `clamp(2.85rem, 6.4vw, 6.35rem)` con `line-height: 0.98` y `max-width: 14.5ch` (`18ch` en `<= 960px`) para dar presencia editorial protagonista sin desbordamiento en desktop ni móvil.

2. **Centrado simétrico y re-animación limpia en Knockout Card (`src/features/works/WorksStage.astro`)**
   - **Causa del desajuste desigual arriba/abajo:** `layoutKnockoutCard(idx)` leía `stage.offsetHeight` sin resetear `stage.style.minHeight` de una tarjeta anterior y posicionaba `cardTop` desde `clickedRow.offsetTop` (borde superior) en lugar de centrar sobre la fila clicada antes de resolver colisiones con las filas superior/inferior.
   - **Solución:** se resetea `stage.style.minHeight = ''` antes de medir, se calcula `cardTop` centrado respecto a `clickedRow` (`offsetTop + offsetHeight / 2 - cardHeight / 2`), y se centra equitativamente entre `aboveBottom` y `belowTop` con `pad = 16`.
   - **Causa de la animación extraña al cambiar de preview abierta:** `openKnockoutCard(idx)` llamaba `koCard.classList.add('is-open')` cuando ya tenía `.is-open`, provocando un salto instantáneo de `top` sin re-ejecutar `ko-cartoon-slam`.
   - **Solución:** si `koCard` ya estaba abierto (`wasOpen`), se retira `.is-open`, se fuerza reflow (`void koCard.offsetWidth`), se actualiza contenido/layout y se vuelve a aplicar `.is-open` en `requestAnimationFrame`.

3. **Miniaturas web de alta calidad (`scripts/generate-repo-thumbs.mjs`)**
   - Subida la resolución de salida de `1280×720` (`quality: 88`) a **`1600×900`** (HiDPI 16:9) con `webp({ quality: 95, smartSubsample: false, effort: 6 })` y variantes `-sm` a `800×450` (`quality: 92`), manteniendo captura Playwright a `1440×810` con `deviceScaleFactor: 2` y espera ampliada (`1100–1400 ms`) tras `document.fonts.ready` para texto y UI nítidos (verificado en `flags-flags.webp` y `dr8p.webp`).

4. **Contraste cromático entre años y puntos del CV PDF (`src/components/PrintCv.astro`)**
   - Cambiado `.print-item-period` (años a la derecha) de violeta `#6d28d9` a **magenta/carmesí `#be185d`**, netamente separado del azul cobalto `#1e4bff` de `.print-timeline-dot` en el lateral izquierdo y alineado con la paleta de chips del CV.

---

## 2. Buscadores de Bugs y Auditoría Estática/E2E

- **`npm run check` (`astro sync && tsc --noEmit`):** 0 errores de tipos.
- **Hallazgo SEO/HTML detectado y corregido:** `PrintCv.astro` usaba `<h1 class="print-name">` para los dos idiomas ocultos (`es`/`en`), generando **3 `<h1>`** en `dist/index.html`. Convertido a `<p class="print-name">` para dejar un único `<h1>` semántico en `HeroSection.astro`.
- **Suite E2E Playwright (`npm run test:e2e`):** 100% verde en Desktop (`1440×900`), Mobile (`390×844`) y No-WebGL2 Fallback.
- **`npm audit --json`:** 10 advisories en dependencias de build/dev (`astro@5.7.13` critical, `sharp`/`zod`/`zod-to-ts` high). Ninguna de estas dependencias se ejecuta en runtime de producción en Vercel (el sitio es SSG estático y `api/contact.ts` tiene 0 dependencias externas). *Nota:* `npm audit fix` requiere salto major a Astro 7 (`--force`), por lo que no se forzó automáticamente para no romper el pipeline actual.

---

## 3. SEO al Máximo en Todas las Plataformas (`src/layouts/BaseLayout.astro`)

- **`<title>`, `<meta name="description">`, `<meta name="keywords">` y `canonical`** apuntando a `https://arixlariel.vercel.app/`.
- **Internacionalización (`hreflang`):** `<link rel="alternate" hreflang="en" ... />`, `hreflang="es"` y `hreflang="x-default"`.
- **OpenGraph (`profile`):** `og:locale` (`en_US`), `og:locale:alternate` (`es_ES`), `og:image` (`1200×630` `og.png`), `og:image:alt`.
- **Twitter/X Cards:** `summary_large_image`, `twitter:creator` (`@arixlariel`), `twitter:image:alt`.
- **Structured Data (`application/ld+json`):** grafo `@graph` con `WebSite` + `ProfilePage` + `Person` (`sameAs` GitHub y LinkedIn, `jobTitle`, `homeLocation`, `knowsLanguage`, `knowsAbout`).
- **Infraestructura:** `robots.txt`, `sitemap.xml`, `site.webmanifest` y un único `<h1>` verificado en `dist/index.html`.

---

## 4. Resultados de `/breaker` (Kill-Box + Hardening)

### Vulnerabilidades encontradas y corregidas en `api/contact.ts`
1. **[CRÍTICO] Bypass de CORS mediante `X-Forwarded-Host` / `Host`:** `getAllowedOrigins(request)` añadía dinámicamente los headers `x-forwarded-host` y `host` a la lista de orígenes permitidos, permitiendo que un atacante enviase `Origin: https://evil.example` + `X-Forwarded-Host: evil.example` para saltarse el bloqueo `403` y obtener `Access-Control-Allow-Origin`.  
   - **Fix:** eliminado el uso de `x-forwarded-host`/`host` de `getAllowedOrigins()`; solo se permiten orígenes configurados explícitamente.
2. **[ALTO] Ausencia de límite de tamaño en el body JSON:** `request.json()` podía parsear payloads arbitrariamente grandes antes de validar longitudes de campos.  
   - **Fix:** añadido límite estricto de `16 KB` (`16384` bytes) con respuesta `413 Payload Too Large` tanto por `Content-Length` como sobre el cuerpo leído.
3. **[MEDIO] Prioridad de IP para rate-limiting:** priorizados `x-real-ip` y `x-vercel-forwarded-for` antes de `x-forwarded-for`.

### Pruebas en Kill-Box (11/11 superadas, 0 hallazgos restantes)
- CORS con `X-Forwarded-Host` spoofed → `403` sin header CORS.
- Payload > 16 KB → `413`.
- JSON malformado → `400`.
- Inyección CRLF en email → `400`.
- Escapado HTML/XSS en plantilla de correo (`<script>`, `<img onerror>`) → neutralizado.
- Ráfaga concurrente (4 peticiones) → `429` en la 4.ª.
- Honeypot → `200` sin invocar Resend.
- Cambio rápido entre Knockout Cards abiertas, `localStorage` corrupto (`__proto__` / XSS), pérdida forzada `WEBGL_lose_context` y viewport extremo `320×568` → 0 `pageerror` y 0 desbordamiento horizontal.

### Test permanente añadido
- `tests/breaker/contact-security.test.mjs` (ejecutable con `node --test tests/breaker/contact-security.test.mjs`).

---

## 5. Decisión de Cierre

El proyecto queda compilado, auditado, endurecido y verificado en local (`check`, `build`, `test:e2e`, `node --test tests/breaker/*.test.mjs`). Queda listo para commit/push final y dar el hito por cerrado, salvo que quieras actualizar Astro a v7 en un PR separado por los advisories de build-time.
