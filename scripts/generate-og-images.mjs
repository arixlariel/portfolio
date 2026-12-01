#!/usr/bin/env node
/**
 * Generador offline determinista de activos visuales en cada build:
 *  - public/avatar.webp            (Avatar optimizado 160x160 < 10 KB para LCP instantáneo)
 *  - public/favicon-32x32.png      (Favicon PNG 32x32)
 *  - public/apple-touch-icon.png   (Apple Touch Icon 180x180)
 *  - public/og.png                 (Tarjeta Open Graph 1200x630 PNG < 110 KB con Satori + Resvg + Sharp)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;
const USERNAME = 'arixlariel';
const FALLBACK_AVATAR = 'https://avatars.githubusercontent.com/u/252066933?v=4';

function h(type, props, ...children) {
  const flat = children.flat().filter((c) => c !== null && c !== undefined && c !== false);
  return {
    type,
    props: {
      ...(props || {}),
      ...(flat.length === 1 ? { children: flat[0] } : flat.length > 1 ? { children: flat } : {}),
    },
  };
}

function loadFonts() {
  const fontDir = path.join(rootDir, 'node_modules', '@fontsource', 'plus-jakarta-sans', 'files');
  return [400, 600, 700, 800].map((weight) => ({
    name: 'Plus Jakarta Sans',
    data: fs.readFileSync(path.join(fontDir, `plus-jakarta-sans-latin-${weight}-normal.woff`)),
    weight,
    style: 'normal',
  }));
}

let sharpModule = null;
async function loadSharp() {
  if (sharpModule !== null) return sharpModule;
  try {
    const mod = await import('sharp');
    sharpModule = mod.default || mod;
  } catch {
    sharpModule = false;
  }
  return sharpModule;
}

async function fetchGitHubSummary() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'arixlariel-portfolio-og',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
  }

  try {
    const res = await fetch(`https://api.github.com/users/${USERNAME}/repos?per_page=100&sort=pushed`, { headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const repos = await res.json();
    if (!Array.isArray(repos)) throw new Error('Invalid payload');
    const active = repos.filter((r) => r && !r.archived && !r.disabled);
    const liveCount = active.filter((r) => r.homepage && String(r.homepage).trim()).length;
    const langs = [...new Set(active.map((r) => r.language).filter(Boolean))].slice(0, 5);
    const avatarUrl = active[0]?.owner?.avatar_url || FALLBACK_AVATAR;
    return { repoCount: active.length, liveCount, langs, avatarUrl };
  } catch {
    return {
      repoCount: 7,
      liveCount: 6,
      langs: ['TypeScript', 'Astro', 'JavaScript', 'Python'],
      avatarUrl: FALLBACK_AVATAR,
    };
  }
}

async function prepareAvatarAssets(avatarUrl) {
  const sharp = await loadSharp();
  try {
    const res = await fetch(avatarUrl);
    if (!res.ok) return null;
    const rawBuf = Buffer.from(await res.arrayBuffer());

    if (sharp) {
      const webpBuf = await sharp(rawBuf)
        .resize(160, 160, { fit: 'cover' })
        .webp({ quality: 86 })
        .toBuffer();
      fs.writeFileSync(path.join(publicDir, 'avatar.webp'), webpBuf);

      const ogPngBuf = await sharp(rawBuf)
        .resize(180, 180, { fit: 'cover' })
        .png({ compressionLevel: 8 })
        .toBuffer();
      return `data:image/png;base64,${ogPngBuf.toString('base64')}`;
    }
    return `data:image/png;base64,${rawBuf.toString('base64')}`;
  } catch {
    return null;
  }
}

async function generateFavicons() {
  const svgPath = path.join(publicDir, 'favicon.svg');
  if (!fs.existsSync(svgPath)) return;
  const svg = fs.readFileSync(svgPath, 'utf8');
  const sharp = await loadSharp();

  for (const [filename, size] of [
    ['favicon-32x32.png', 32],
    ['apple-touch-icon.png', 180],
  ]) {
    const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: size } });
    let png = resvg.render().asPng();
    if (sharp) {
      png = await sharp(png).png({ compressionLevel: 9 }).toBuffer();
    }
    fs.writeFileSync(path.join(publicDir, filename), png);
  }
}

function buildPortfolioOgCard({ repoCount, liveCount, langs, avatarDataUri }) {
  const pillLangs = langs.length ? langs : ['TypeScript', 'Astro', 'JavaScript', 'Python'];

  return h(
    'div',
    {
      style: {
        width: OG_WIDTH,
        height: OG_HEIGHT,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '56px 68px',
        backgroundColor: '#06080F',
        backgroundImage:
          'radial-gradient(circle at 14% 18%, rgba(34, 211, 238, 0.22) 0%, rgba(6, 8, 15, 0) 46%), ' +
          'radial-gradient(circle at 88% 22%, rgba(99, 102, 241, 0.28) 0%, rgba(6, 8, 15, 0) 50%), ' +
          'radial-gradient(circle at 76% 88%, rgba(168, 85, 247, 0.22) 0%, rgba(6, 8, 15, 0) 48%)',
        color: '#F8FAFC',
        fontFamily: 'Plus Jakarta Sans',
        position: 'relative',
      },
    },
    // Top Accent Bar
    h(
      'div',
      {
        style: {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 6,
          display: 'flex',
          backgroundImage: 'linear-gradient(90deg, #22D3EE 0%, #6366F1 50%, #A855F7 80%, #10B981 100%)',
        },
      },
    ),
    // Header Row
    h(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
        },
      },
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 20px',
            borderRadius: 999,
            backgroundColor: 'rgba(16, 185, 129, 0.12)',
            border: '1.5px solid rgba(16, 185, 129, 0.4)',
            color: '#6EE7B7',
            fontSize: 20,
            fontWeight: 700,
          },
        },
        h('div', {
          style: {
            width: 11,
            height: 11,
            borderRadius: 999,
            backgroundColor: '#10B981',
            display: 'flex',
          },
        }),
        h('div', { style: { display: 'flex' } }, 'GitHub Sync · Portafolio Interactivo'),
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            color: '#94A3B8',
            fontSize: 22,
            fontWeight: 600,
          },
        },
        'arixlariel.github.io/portfolio',
      ),
    ),
    // Main Center Block
    h(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 44,
          width: '100%',
        },
      },
      h(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
            maxWidth: 780,
          },
        },
        h(
          'div',
          {
            style: {
              display: 'flex',
              fontSize: 78,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              lineHeight: 1.04,
              color: '#FFFFFF',
            },
          },
          '@arixlariel',
        ),
        h(
          'div',
          {
            style: {
              display: 'flex',
              fontSize: 30,
              fontWeight: 600,
              lineHeight: 1.38,
              color: '#CBD5E1',
            },
          },
          'Proyectos web, herramientas y repositorios de código abierto sincronizados en tiempo real.',
        ),
      ),
      avatarDataUri
        ? h(
            'div',
            {
              style: {
                display: 'flex',
                padding: 5,
                borderRadius: 42,
                backgroundImage: 'linear-gradient(135deg, #22D3EE, #6366F1, #A855F7)',
              },
            },
            h('img', {
              src: avatarDataUri,
              width: 168,
              height: 168,
              style: {
                borderRadius: 38,
                backgroundColor: '#0F172A',
              },
            }),
          )
        : null,
    ),
    // Bottom Stats & Stack Pills
    h(
      'div',
      {
        style: {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          paddingTop: 26,
          borderTop: '1.5px solid rgba(148, 163, 184, 0.16)',
        },
      },
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: 14,
          },
        },
        ...pillLangs.map((lang) =>
          h(
            'div',
            {
              style: {
                display: 'flex',
                padding: '9px 18px',
                borderRadius: 999,
                backgroundColor: 'rgba(30, 41, 59, 0.78)',
                border: '1px solid rgba(148, 163, 184, 0.25)',
                color: '#E2E8F0',
                fontSize: 19,
                fontWeight: 700,
              },
            },
            String(lang),
          ),
        ),
      ),
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: 24,
            fontSize: 21,
            fontWeight: 700,
            color: '#38BDF8',
          },
        },
        h('div', { style: { display: 'flex' } }, `${repoCount} repositorios`),
        h('div', { style: { color: '#475569', display: 'flex' } }, '·'),
        h('div', { style: { color: '#34D399', display: 'flex' } }, `${liveCount} webs activas`),
      ),
    ),
  );
}

async function main() {
  fs.mkdirSync(publicDir, { recursive: true });
  const fonts = loadFonts();
  const summary = await fetchGitHubSummary();
  const avatarDataUri = await prepareAvatarAssets(summary.avatarUrl);
  await generateFavicons();

  const vnode = buildPortfolioOgCard({ ...summary, avatarDataUri });
  const svg = await satori(vnode, { width: OG_WIDTH, height: OG_HEIGHT, fonts });
  const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: OG_WIDTH } });
  let pngBuffer = resvg.render().asPng();

  const sharp = await loadSharp();
  if (sharp) {
    pngBuffer = await sharp(pngBuffer)
      .png({ palette: true, quality: 92, compressionLevel: 9, effort: 9 })
      .toBuffer();
  }

  const outPath = path.join(publicDir, 'og.png');
  fs.writeFileSync(outPath, pngBuffer);
  console.log(`[og] Generado public/og.png (${Math.round(pngBuffer.length / 1024)} KB) + iconos + avatar.webp`);
}

main().catch((err) => {
  console.error('[og] Error generando activos:', err);
  process.exit(1);
});
