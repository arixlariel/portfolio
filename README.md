# Portafolio — `@arixlariel` 🚀

Portafolio web interactivo y ultrarrápido sincronizado automáticamente con todos los repositorios públicos de [`github.com/arixlariel`](https://github.com/arixlariel), publicado en **[`https://arixlariel.github.io/portfolio/`](https://arixlariel.github.io/portfolio/)**.

---

## Tecnologías y arquitectura

- **Astro 5 + Tailwind CSS 4 (`@tailwindcss/vite`)**: HTML estático pre-renderizado con hojas de estilo inline (`inlineStylesheets: 'always'`), cero bloqueo de renderizado y *Zero CLS*
- **Web Components nativos (0 KB de frameworks externos)**:
  - **`<repo-showcase>`**: Filtrado instantáneo por estado (`Todos`, `Con web`, `Solo repo`) y lenguaje, buscador rápido con atajo `/` y sincronización en vivo contra la API de GitHub con caché en `sessionStorage`
  - **`<theme-toggle>`**: Conmutador instantáneo entre modo oscuro Aurora y modo claro sin parpadeos (*Zero FOUC*)
- **Efectos GPU a 60 fps**: Fondo Aurora animado, iluminación radial *spotlight* por tarjeta e inclinación magnética 3D delegada en un único `requestAnimationFrame`
- **SEO y Open Graph automatizado (`1200×630`)**:
  - Tarjeta social `og.png`, `avatar.webp` e iconos generados automáticamente en cada compilación con **Satori**, **Resvg (`@resvg/resvg-js`)**, **Plus Jakarta Sans** y **Sharp**
  - Datos estructurados **Schema.org JSON-LD** (`ProfilePage` + `Person` + `ItemList` de `SoftwareSourceCode`), `canonical`, `sitemap.xml` y `robots.txt`
- **GitHub Actions + GitHub Pages**: Despliegue automático en cada `push` a `main` y recompilación programada diaria (`04:00 UTC`) para pre-renderizar repositorios nuevos

---

## Desarrollo local

```bash
git clone https://github.com/arixlariel/portfolio.git
cd portfolio
npm install
npm run dev
```
