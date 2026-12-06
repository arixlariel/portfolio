# Ariel Bustillo León — Portfolio 🔭

Portafolio web interactivo a modo de currículum sincronizado automáticamente con mi cuenta de GitHub. Diseñado desde cero como una aplicación estática ultrarrápida orientada a **rendimiento, Zero CLS y arquitectura modular sin frameworks de runtime en el cliente para priorizar el rendimiento móvil

---

## Índice

1. [Tecnologías e Integraciones](#1-tecnologías-e-integraciones)
2. [Estructura de Archivos](#2-estructura-de-archivos)
3. [Sincronización con GitHub y Previews](#3-sincronización-con-github-y-previews)
4. [Estilos, Deeplinks y Accesibilidad](#4-estilos-deeplinks-y-accesibilidad)
5. [SEO y Rendimiento](#5-seo-y-rendimiento)
6. [Despliegue local](#6-despliegue-local)

---

## 1. Tecnologías e Integraciones

Este repositorio reúne mi carta de presentación técnica, mis proyectos destacados y mi currículum en un único portal bilingüe (**ES / EN**) con descarga directa del CV en PDF, búsqueda instantánea, paleta de comandos (`⌘K` / `Ctrl+K`), copiado directo de correo al portapapeles y compartición mediante código **QR dinámico**.

| Área | Implementación | Propósito |
| :--- | :--- | :--- |
| **Portafolio vivo** | **Astro 5 + `<repo-showcase>`** | Pre-renderizado estático en build con reconciliación en vivo frente a la API pública de GitHub |
| **Currículum integrado** | **[`src/data/cv.json`](src/data/cv.json) + `generate-cv-pdfs.mjs`** | Sección Bento con perfil, idiomas, experiencia y formación, más generación automática en build de `cv-es.pdf` y `cv-en.pdf` (A4 doble cara en estilo Aurora) |
| **Miniaturas 16:9** | **Playwright + Satori + Resvg + Sharp** | Capturas reales en vivo para repositorios con web activa y carátulas vectoriales para repos de código |
| **Sistema de temas** | **6 universos visuales (`<style-switcher>`)** | 3 temas principales (*Aurora*, *Cyberpunk*, *Japón*) y 3 secretos (*Voynich*, *Antiguo*, *Mixteca*) con carga bajo demanda |
| **Deeplinks y QR** | **[`src/utils/deeplink.ts`](src/utils/deeplink.ts) + `<qr-modal>`** | Enlaces profundos con idioma (`?lang=`), tema (`?theme=`, incluidos los estilos ocultos) y anclas, reflejados en el QR en tiempo real |
| **Calidad continua** | **GitHub Actions + Lighthouse CI** | Despliegue automático en GitHub Pages, cron diario y auditoría Lighthouse en Mobile y Desktop |

- **Astro 5 + Tailwind CSS 4 (`@tailwindcss/vite`)**
  - Generación estática (`output: 'static'`) con hojas de estilo inline (`inlineStylesheets: 'always'`) para eliminar peticiones bloqueantes en el primer pintado
  - Diseño CSS-first con variables semánticas (`@theme` y custom properties por tema), grid Masonry adaptable de hasta 4 columnas (`max-w-[1680px]`) y *Zero CLS*
- **Web Components nativos y TypeScript estricto**
  - Toda la interactividad en cliente se encapsula en Custom Elements sin dependencias de runtime (`<repo-showcase>`, `<style-switcher>`, `<command-palette>`, `<qr-modal>`), reduciendo el JavaScript enviado al navegador
  - Helpers compartidos en `src/utils/` para portapapeles (`Async Clipboard` + fallback `execCommand`), deeplinks (`URLSearchParams`), modales nativos `<dialog>` (`showModal()` + `closedby="any"`), cliente GitHub y generación de SVG QR
- **Motor de efectos, parallax e inclinación 3D**
  - Escenario de fondo aislado con `contain: strict` y parallax vinculado al scroll (`animation-timeline: scroll(root block)` con fallback normalizado en JS)
  - Inclinación 3D con brillo especular y micro-interacciones magnéticas activas exclusivamente en dispositivos con puntero fino (`pointer: fine`) y desactivadas automáticamente bajo `prefers-reduced-motion: reduce` o modo rendimiento móvil
- **Pipeline de generación gráfica y CV PDF (`Satori` + `Resvg` + `Playwright`)**
  - Generación automatizada en cada compilación de tarjeta Open Graph (`1200×630`), favicons, `avatar.webp`, miniaturas WebP (`640×360` y variantes `-sm.webp`) optimizadas por debajo de `30 KB` y los currículums PDF bilingües (`cv-es.pdf` y `cv-en.pdf`) en formato A4 doble cara con estilo Aurora

---

## 2. Estructura de Archivos

```text
portfolio/
├── .github/
│   └── workflows/
│       └── deploy.yml                   <-- Build Astro 5, Playwright, GitHub Pages, Cron 02:00 CET y Lighthouse CI
├── public/
│   ├── thumbs/                          <-- Miniaturas 16:9 WebP y variantes -sm para cada repositorio
│   ├── apple-touch-icon.png / favicon.* <-- Iconos generados automáticamente desde el avatar de GitHub
│   ├── avatar.webp                      <-- Avatar local optimizado para carga inmediata (fetchpriority="high")
│   ├── cv-es.pdf / cv-en.pdf            <-- PDFs A4 doble cara (estilo Aurora) generados en build desde cv.json
│   └── og.png                           <-- Tarjeta Open Graph 1200×630 generada en build
├── scripts/
│   ├── generate-cv-pdfs.mjs             <-- Renderiza cv-es.pdf y cv-en.pdf A4 en estilo Aurora con Playwright
│   ├── generate-og-images.mjs           <-- Genera og.png, avatar.webp y favicons
│   ├── generate-repo-thumbs.mjs         <-- Capturas headless con Playwright y carátulas Satori + Resvg
│   ├── refresh-self-thumb.mjs           <-- Regenera la miniatura del propio portafolio tras el build
│   └── run-lighthouse-audit.mjs         <-- Auditoría automatizada de Lighthouse (Mobile y Desktop)
├── src/
│   ├── components/
│   │   ├── CommandPalette.astro         <-- Paleta ⌘K/Ctrl+K, búsqueda fuzzy, acciones rápidas y sistema toast
│   │   ├── CvSection.astro              <-- Sección Bento de currículum + botón de copia directa de correo
│   │   ├── PrintCv.astro                <-- Plantilla de impresión A4 doble cara (estilo Boreal, ES/EN)
│   │   ├── QrModal.astro                <-- Modal <dialog> con QR SVG dinámico sincronizado con el idioma activo
│   │   ├── RepoCard.astro               <-- Tarjeta de proyecto con badges, barra de lenguajes y enlaces
│   │   ├── RepoShowcase.astro           <-- Hero, buscador en vivo, estadísticas y reconciliación GitHub
│   │   ├── StyleSwitcher.astro          <-- Selector de estilos visuales con previsualizadores vectoriales
│   │   ├── ThemeBackgroundFx.astro      <-- Escenas vectoriales y partículas para Aurora, Cyberpunk y Japón
│   │   └── ThemeBackgroundFxHidden.astro <-- Escenas bajo demanda para Voynich, Antiguo y Mixteca
│   ├── config/
│   │   ├── cv.ts                        <-- Fuente de datos del currículum (perfil, experiencia, formación, idiomas)
│   │   ├── i18n.ts                      <-- Diccionario bilingüe completo (ES / EN) y formateo de tiempos
│   │   ├── site.ts                      <-- Configuración global, URLs, cuenta de GitHub y paleta de lenguajes
│   │   └── themes.ts                    <-- Metadatos de los 6 temas (3 seleccionables + 3 secretos)
│   ├── data/
│   │   └── cv.json                      <-- Fuente única estructurada del CV (ES / EN) para web e impresión
│   ├── layouts/
│   │   └── BaseLayout.astro             <-- Layout maestro con script anti-FOUC, filtros SVG, Schema.org y scroll FX
│   ├── pages/
│   │   ├── 404.astro                    <-- Página de error 404 integrada con el sistema de temas
│   │   ├── index.astro                  <-- Portada principal + datos estructurados JSON-LD (Person / ItemList)
│   │   ├── robots.txt.ts                <-- Generación dinámica de directivas para rastreadores
│   │   ├── site.webmanifest.ts          <-- Manifiesto PWA dinámico
│   │   └── sitemap.xml.ts               <-- Sitemap XML generado en compilación
│   ├── styles/
│   │   └── global.css                   <-- Design tokens, animaciones por tema, parallax y modo rendimiento móvil
│   └── utils/
│       ├── clipboard.ts                 <-- Copiado al portapapeles con fallback legacy y restauración de foco
│       ├── deeplink.ts                  <-- Lectura, construcción y sincronización de ?lang y ?theme
│       ├── dialog.ts                    <-- Cierre animado top-layer, light-dismiss y escape HTML compartido
│       ├── github.ts                    <-- Cliente GitHub API (build) y normalización de URLs/slugs
│       ├── print.ts                     <-- Descarga directa de cv-es.pdf / cv-en.pdf e impresión A4 según idioma
│       └── qr.ts                        <-- Generador vectorial SVG de códigos QR (nivel de corrección Q)
├── astro.config.mjs                     <-- Configuración de Astro 5, Tailwind v4 y compresión HTML
├── package.json                         <-- Dependencias y pipeline npm run build
└── tsconfig.json                        <-- TypeScript estricto y alias @/
```

---

## 3. Sincronización con GitHub y Previews

El portafolio está vinculado al identificador inmutable de GitHub (`252066933`) para evitar desincronizaciones ante cambios de nombre de usuario, biografía o repositorios:

- **Sincronización con GitHub (`<repo-showcase>`)**: En cada build se obtienen perfil, repositorios, estrellas, forks, porcentajes reales de lenguajes y el orden exacto de los repositorios **fijados (`Pinned`)** en el perfil. En el navegador se vuelve a consultar la API pública de GitHub respetando el orden fijado y reflejando cambios al instante sin esperar al siguiente despliegue
- **Previews (`scripts/generate-repo-thumbs.mjs`)**: Para los repositorios con web desplegada Playwright lanza Chromium headless, espera a que la página estabilice fuentes/animaciones y genera capturas WebP (`640×360` y `420×236`). En repositorios de solo código, Satori + Resvg renderizan una carátula estilo terminal recopilando estadísticas del proyecto

---

## 4. Estilos, Deeplinks y Accesibilidad

- **Script de pintado (`BaseLayout.astro`)**: Resuelve `?lang=` (o `?theme=`) de la URL y `localStorage` antes del primer renderizado para evitar parpadeos de idioma o tema, aplicando `theme-color` y cargando tipografías externas únicamente cuando el usuario las necesite
- **Deeplinks y QRs**
  - Se soportan `?lang=es|en`, `?theme=aurora|cyberpunk|japon` así como los estilos ocultos (`?theme=voynich|antiguo|mixteca`, aplicando el tema en la sesión sin persistirlo tras recargar sin parámetro) y anclas directas (`#proyectos`, `#sobre-mi`). Con los idiomas se regenera en el cliente el SVG del código QR, ajustando el enlace copiable del pie
- **Generación automática de CV en PDF (`generate-cv-pdfs.mjs` + `PrintCv.astro`)**:
  - A partir de la fuente única [`src/data/cv.json`](src/data/cv.json) y los repositorios fijados de GitHub, Playwright renderiza en cada build `cv-es.pdf` y `cv-en.pdf` en **A4 doble cara** (2 carillas fijas) con el fondo real **Aurora** capturado de `.fx-aurora` y enlace clicable en contacto y proyectos
  - **Cara 1:** cabecera con saludo, perfil, competencias, educación, experiencia e idiomas; **Cara 2:** hasta 6 repositorios fijados (`Pinned`) con capturas 16:9, descripción y porcentajes de lenguajes
  - Al pulsar el botón **CV** (o desde `⌘K` / `Ctrl+K`), [`src/utils/print.ts`](src/utils/print.ts) detecta el idioma activo en ese momento (`ES` / `EN`) y descarga `Ariel_Bustillo_Leon_CV_ES.pdf` o `Ariel_Bustillo_Leon_CV_EN.pdf`
- **Accesibilidad**:
  - Navegación completa por teclado (`Ctrl+K` o `⌘K` para abrir el menu de accesos directos)
  - Notificaciones tipo toast (`role="status"`, `aria-live="polite"`) al copiar el correo, enlaces, cambiar de idioma o desbloquear los estilos ocultos...

---

## 5. SEO y Rendimiento

- **Datos estructurados en `Schema.org`**: Emisión en [`src/pages/index.astro`](src/pages/index.astro) de grafos `WebSite`, `ProfilePage`, `Person` (formación, idiomas, enlaces sociales y habilidades) e `ItemList` con los proyectos publicados
- **Metadatos configurados**: Tarjeta `og.png` (`1200×630`), `canonical`, `sitemap.xml`, `robots.txt` y `site.webmanifest` en build
- **Pantallas táctiles**: Se desactivan partículas decorativas pesadas, filtros SVG y el parallax continuo para mantener una frecuencia de refresco estable en todo tipo de procesador

---

## 6. Despliegue local

```bash
git clone https://github.com/arixlariel/portfolio.git
cd portfolio
npm install
npm run dev
```
