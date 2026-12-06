# Ariel Bustillo León — Portfolio 🚀

Portafolio web interactivo y currículum técnico sincronizado automáticamente con mi cuenta de GitHub [`@arixlariel`](https://github.com/arixlariel) (`ID 252066933`), publicado en **[`https://arixlariel.github.io/portfolio/`](https://arixlariel.github.io/portfolio/)**.

Diseñado desde cero como una aplicación estática ultrarrápida orientada a **rendimiento (Core Web Vitals / Zero CLS)**, **accesibilidad**, **automatización CI/CD** y **arquitectura modular sin frameworks de runtime en cliente**.

---

## Índice

1. [Resumen y Enfoque](#1-resumen-y-enfoque)
2. [Arquitectura y Tecnologías](#2-arquitectura-y-tecnologías)
3. [Estructura de Archivos](#3-estructura-de-archivos)
4. [Sincronización con GitHub y Generación de Miniaturas](#4-sincronización-con-github-y-generación-de-miniaturas)
5. [Sistema de Temas, i18n, Deeplinks y Accesibilidad](#5-sistema-de-temas-i18n-deeplinks-y-accesibilidad)
6. [SEO, Open Graph y Rendimiento](#6-seo-open-graph-y-rendimiento)
7. [Despliegue, CI/CD y Desarrollo Local](#7-despliegue-cicd-y-desarrollo-local)

---

## 1. Resumen y Enfoque

Este repositorio reúne mi carta de presentación técnica, mis proyectos destacados y mi currículum en un único portal bilingüe (**ES / EN**) con descarga directa del CV en PDF, búsqueda instantánea, paleta de comandos (`⌘K` / `Ctrl+K`), copiado directo de correo al portapapeles y compartición mediante código **QR dinámico**.

| Área | Implementación | Propósito |
| :--- | :--- | :--- |
| **Portafolio vivo** | **Astro 5 + `<repo-showcase>`** | Pre-renderizado estático en build con reconciliación en vivo frente a la API pública de GitHub |
| **Currículum integrado** | **[`src/config/cv.ts`](src/config/cv.ts) + `/cv.pdf`** | Sección Bento con perfil, idiomas, experiencia y formación, más copia automática del `CV*.pdf` más reciente |
| **Miniaturas 16:9** | **Playwright + Satori + Resvg + Sharp** | Capturas reales en vivo para repositorios con web activa y carátulas vectoriales para repos de código |
| **Sistema de temas** | **6 universos visuales (`<style-switcher>`)** | 3 temas principales (*Aurora*, *Cyberpunk*, *Japón*) y 3 secretos (*Voynich*, *Antiguo*, *Mixteca*) con carga bajo demanda |
| **Deeplinks y QR** | **[`src/utils/deeplink.ts`](src/utils/deeplink.ts) + `<qr-modal>`** | Enlaces profundos con idioma (`?lang=`), tema (`?theme=`), búsqueda (`?q=`) y anclas, reflejados en el QR en tiempo real |
| **Calidad continua** | **GitHub Actions + Lighthouse CI** | Despliegue automático en GitHub Pages, cron diario y auditoría Lighthouse en Mobile y Desktop |

---

## 2. Arquitectura y Tecnologías

- **Astro 5 + Tailwind CSS 4 (`@tailwindcss/vite`)**
  - Generación estática (`output: 'static'`) con hojas de estilo inline (`inlineStylesheets: 'always'`) para eliminar peticiones bloqueantes en el primer pintado
  - Diseño CSS-first con variables semánticas (`@theme` y custom properties por tema), grid Masonry adaptable de hasta 4 columnas (`max-w-[1680px]`) y *Zero CLS*
- **Web Components nativos y TypeScript estricto**
  - Toda la interactividad en cliente se encapsula en Custom Elements sin dependencias de runtime (`<repo-showcase>`, `<style-switcher>`, `<command-palette>`, `<qr-modal>`), reduciendo el JavaScript enviado al navegador
  - Helpers compartidos en `src/utils/` para portapapeles (`Async Clipboard` + fallback `execCommand`), deeplinks (`URLSearchParams`), modales nativos `<dialog>` (`showModal()` + `closedby="any"`), cliente GitHub y generación de SVG QR
- **Motor de efectos, parallax e inclinación 3D**
  - Escenario de fondo aislado con `contain: strict` y parallax vinculado al scroll (`animation-timeline: scroll(root block)` con fallback normalizado en JS)
  - Inclinación 3D con brillo especular y micro-interacciones magnéticas activas exclusivamente en dispositivos con puntero fino (`pointer: fine`) y desactivadas automáticamente bajo `prefers-reduced-motion: reduce` o modo rendimiento móvil
- **Pipeline de generación gráfica (`Satori` + `Resvg` + `Playwright`)**
  - Generación automatizada en cada compilación de tarjeta Open Graph (`1200×630`), favicons, `avatar.webp` y miniaturas WebP (`640×360` y variantes `-sm.webp`) optimizadas por debajo de `30 KB`

---

## 3. Estructura de Archivos

```text
portfolio/
├── .github/
│   └── workflows/
│       └── deploy.yml                   <-- Build Astro 5, Playwright, GitHub Pages, Cron 02:00 CET y Lighthouse CI
├── public/
│   ├── thumbs/                          <-- Miniaturas 16:9 WebP y variantes -sm para cada repositorio
│   ├── apple-touch-icon.png / favicon.* <-- Iconos generados automáticamente desde el avatar de GitHub
│   ├── avatar.webp                      <-- Avatar local optimizado para carga inmediata (fetchpriority="high")
│   ├── cv.pdf                           <-- Copia automatizada del archivo CV*.pdf más reciente de la raíz
│   └── og.png                           <-- Tarjeta Open Graph 1200×630 generada en build
├── scripts/
│   ├── generate-og-images.mjs           <-- Genera og.png, avatar.webp, favicons y copia /cv.pdf
│   ├── generate-repo-thumbs.mjs         <-- Capturas headless con Playwright y carátulas Satori + Resvg
│   ├── refresh-self-thumb.mjs           <-- Regenera la miniatura del propio portafolio tras el build
│   └── run-lighthouse-audit.mjs         <-- Auditoría automatizada de Lighthouse (Mobile y Desktop)
├── src/
│   ├── components/
│   │   ├── CommandPalette.astro         <-- Paleta ⌘K/Ctrl+K, búsqueda fuzzy, acciones rápidas y sistema toast
│   │   ├── CvSection.astro              <-- Sección Bento de currículum + botón de copia directa de correo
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
│       ├── deeplink.ts                  <-- Lectura, construcción y sincronización de ?lang, ?theme y ?q
│       ├── dialog.ts                    <-- Cierre animado top-layer, light-dismiss y escape HTML compartido
│       ├── github.ts                    <-- Cliente GitHub API (build) y normalización de URLs/slugs
│       └── qr.ts                        <-- Generador vectorial SVG de códigos QR (nivel de corrección Q)
├── astro.config.mjs                     <-- Configuración de Astro 5, Tailwind v4 y compresión HTML
├── package.json                         <-- Dependencias y pipeline npm run build
└── tsconfig.json                        <-- TypeScript estricto y alias @/
```

---

## 4. Sincronización con GitHub y Generación de Miniaturas

El portafolio está vinculado al identificador numérico inmutable de GitHub (`252066933`) para evitar desincronizaciones ante cambios de nombre de usuario, biografía o repositorios:

- **Pre-renderizado + Reconciliación en cliente (`<repo-showcase>`)**: En cada build se obtienen perfil, repositorios, estrellas, forks y porcentajes reales de lenguajes; en el navegador se vuelve a consultar la API pública de GitHub para reflejar al instante nuevos repos, descripciones o fechas de push sin esperar al siguiente despliegue
- **Miniaturas duales (`scripts/generate-repo-thumbs.mjs`)**:
  - **Repositorios con web desplegada**: Playwright lanza Chromium headless, espera a que la página estabilice fuentes/animaciones y genera capturas WebP (`640×360` y `420×236`)
  - **Repositorios de librería/código**: Satori + Resvg renderizan una carátula tipográfica estilo terminal con lenguaje dominante y estadísticas del proyecto

---

## 5. Sistema de Temas, i18n, Deeplinks y Accesibilidad

- **Script síncrono anti-FOUC (`BaseLayout.astro`)**: Resuelve `?lang=` / `?theme=` de la URL y `localStorage` antes del primer pintado para evitar parpadeos de idioma o tema, aplicando `theme-color` y cargando tipografías externas únicamente cuando el usuario activa un tema que las requiere
- **Montaje diferido de escenas (`<template>`)**: El DOM vectorial de cada universo visual solo se inyecta en `#fx-stage` cuando ese tema está activo; los temas secretos (*Voynich*, *Antiguo*, *Mixteca*) son efímeros por sesión y se desbloquean desde la paleta de comandos o escribiendo `/secret` en el buscador
- **Sistema de deeplinks y QR dinámico**:
  - Soporta `?lang=es|en`, `?theme=aurora|cyberpunk|japon`, `?q=<búsqueda>` y anclas directas (`#proyectos`, `#sobre-mi`)
  - Al cambiar de idioma se actualiza la URL con `history.replaceState` y `<qr-modal>` regenera en el cliente el SVG del código QR (`?lang=es` o `?lang=en`) junto con el enlace copiable del pie
- **Accesibilidad y UX**:
  - Navegación por teclado completa (`/` para buscar, `⌘K` / `Ctrl+K` para paleta de comandos, `Esc` y clic fuera para cerrar modales `<dialog>`)
  - Región viva (`role="status"`, `aria-live="polite"`) para notificaciones toast al copiar el correo, copiar enlaces, cambiar idioma o desbloquear estilos

---

## 6. SEO, Open Graph y Rendimiento

- **Datos estructurados Schema.org (JSON-LD)**: Emisión en [`src/pages/index.astro`](src/pages/index.astro) de grafos `WebSite`, `ProfilePage`, `Person` (formación, idiomas, enlaces sociales y habilidades) e `ItemList` con los proyectos publicados
- **Metadatos sociales completos**: Tarjeta `og.png` (`1200×630`), `canonical`, `sitemap.xml`, `robots.txt` y `site.webmanifest` generados en build
- **Modo rendimiento móvil y ahorro de batería**: En dispositivos táctiles (`hover: none`, `pointer: coarse`, `<= 1024px`) y bajo `prefers-reduced-motion: reduce`, se desactivan partículas decorativas pesadas, filtros SVG y parallax continuo para mantener `60 fps` estables

---

## 7. Despliegue, CI/CD y Desarrollo Local

El flujo definido en [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) ejecuta automáticamente en cada `push` a `main` y mediante cron diario a las `02:00 CET`:

1. Instalación de dependencias (`Node 22`) y navegador Chromium de Playwright
2. Ejecución de `npm run build` (generación de `og.png`, `/cv.pdf`, capturas WebP, compilación estática de Astro 5 y refresco de miniatura propia)
3. Verificación estricta de artefactos (`index.html`, `404.html`, `og.png`, `cv.pdf`, favicons, miniaturas WebP, manifest y SEO)
4. Publicación en **GitHub Pages** y ejecución posterior de **Lighthouse CI** en Mobile y Desktop

### Desarrollo local

```bash
git clone https://github.com/arixlariel/portfolio.git
cd portfolio
npm install
npm run dev
```
