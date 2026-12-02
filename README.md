# arixlariel 🚀

Portafolio web interactivo y ultrarrápido sincronizado automáticamente con la cuenta de GitHub [`@arixlariel`](https://github.com/arixlariel) (`ID 252066933`), publicado en **[`https://arixlariel.github.io/portfolio/`](https://arixlariel.github.io/portfolio/)**.

---

## Tecnologías y arquitectura

- **Astro 5 + Tailwind CSS 4 (`@tailwindcss/vite`)**: HTML estático pre-renderizado en modo oscuro con hojas de estilo inline (`inlineStylesheets: 'always'`), cuadrícula panorámica de hasta 4 columnas (`max-w-[1600px]`) y *Zero CLS*
- **Reconciliación completa en tiempo real (`<repo-showcase>`)**: Vinculado al ID numérico inmutable de GitHub (`252066933`) para sincronizar al vuelo foto de perfil, nombre de usuario, biografía, repos añadidos/eliminados/renombrados, enlaces, descripciones, ordenamiento y porcentajes de lenguajes
- **Miniaturas `16:9` automáticas (`scripts/generate-repo-thumbs.mjs`)**: Captura real en vivo con Chromium headless (**Playwright**) optimizada en WebP (`640×360`, `< 30 KB`) para cada repo con web activa, y carátula estilo terminal con **Satori + Resvg + Sharp** para repositorios solo de código
- **Física fluida y ondulación en hover (60 fps)**: Simulación de oscilador armónico amortiguado (inercia líquida + filtro SVG `feTurbulence` / `feDisplacementMap` dinámico sobre la miniatura activa) que se suspende a `0% CPU/GPU` en reposo
- **SEO y Open Graph automatizado (`1200×630`)**: Tarjeta `og.png`, `avatar.webp` e iconos generados en cada build, junto con **Schema.org JSON-LD** (`ProfilePage` + `Person` + `ItemList`), `canonical`, `sitemap.xml` y `robots.txt`
- **GitHub Actions + GitHub Pages**: Despliegue automático en cada `push` a `main` y recompilación diaria a las `02:00 CET` para regenerar capturas y HTML estático

---

## Desarrollo local

```bash
git clone https://github.com/arixlariel/portfolio.git
cd portfolio
npm install
npm run dev
```
