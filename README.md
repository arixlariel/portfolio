# arixlariel 🚀

Portafolio web interactivo y ultrarrápido sincronizado automáticamente con la cuenta de GitHub [`@arixlariel`](https://github.com/arixlariel) (`ID 252066933`), publicado en **[`https://arixlariel.github.io/portfolio/`](https://arixlariel.github.io/portfolio/)**.

---

## Tecnologías y arquitectura

- **Astro 5 + Tailwind CSS 4 (`@tailwindcss/vite`)**: HTML estático pre-renderizado en modo oscuro con hojas de estilo inline (`inlineStylesheets: 'always'`), cuadrícula panorámica de hasta 4 columnas (`max-w-[1600px]`) y *Zero CLS*
- **Reconciliación completa en tiempo real (`<repo-showcase>`)**: Vinculado al ID numérico inmutable de GitHub (`252066933`) para sincronizar foto de perfil, favicon de pestaña, nombre de usuario, biografía, repos añadidos/eliminados/renombrados, enlaces, descripciones, ordenamiento, forks recibidos, estrellas y porcentajes de lenguajes
- **CV integrado y descarga directa (`CV1 [ENG].pdf`)**: Sección Bento con perfil, idiomas, experiencia y formación ([`src/config/cv.ts`](src/config/cv.ts)), más copia automática del archivo `CV*.pdf` más reciente de la raíz a `/cv.pdf` para descarga directa
- **Miniaturas `16:9` automáticas (`scripts/generate-repo-thumbs.mjs`)**: Captura real en vivo con Chromium headless (**Playwright**) optimizada en WebP (`640×360`, `< 30 KB`) para cada repo con web activa, y carátula estilo terminal con **Satori + Resvg + Sharp** para repositorios solo de código
- **Estilos visuales interactivos (`<style-switcher>`)**: Selector discreto limpio con previsualizadores cromáticos vectoriales animados y persistencia anti-FOUC para los 4 estilos activos (*Aurora · Espacio & Boreal*, *Cyberpunk · Night City*, *Japón · Fuji & Sakura* y *Mixteca · Bronze & Sol*), manteniendo además conservados y actualizados en el código y la arquitectura los 2 universos ocultos (*Voynich · Códice Arcano* y *Antiguo · Egipto & Creta*)
- **Inclinación 3D y scroll a 60 fps**: Efecto 3D con brillo especular, ornamentos por estilo y parallax vinculado al scroll en un escenario aislado con `contain: strict`
- **SEO y Open Graph automatizado (`1200×630`)**: Tarjeta `og.png`, `avatar.webp` y favicons generados a partir de tu foto de perfil de GitHub, junto con **Schema.org JSON-LD**, `canonical`, `sitemap.xml` y `robots.txt`
- **GitHub Actions + GitHub Pages**: Despliegue automático en cada `push` a `main` y recompilación diaria a las `02:00 CET`

---

## Desarrollo local

```bash
git clone https://github.com/arixlariel/portfolio.git
cd portfolio
npm install
npm run dev
```
