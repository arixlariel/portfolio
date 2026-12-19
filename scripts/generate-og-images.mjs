#!/usr/bin/env node
/**
 * Generador automático de activos visuales y CV en cada build:
 *  - public/avatar.webp            (Avatar optimizado 240x240 WebP para LCP instantáneo)
 *  - public/favicon-32x32.png      (Favicon circular con la foto real de GitHub)
 *  - public/favicon-192x192.png    (Icono circular 192x192 con la foto real de GitHub)
 *  - public/apple-touch-icon.png   (Icono redondeado 180x180 con la foto real de GitHub)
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
const GITHUB_USER_ID = 252066933;
const FALLBACK_USERNAME = 'arixlariel';
const FALLBACK_AVATAR = 'https://avatars.githubusercontent.com/u/252066933?v=4';
const SITE_URL = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
  'https://arixlariel.vercel.app'
).replace(/\/+$/, '');
const SITE_DISPLAY_HOST = SITE_URL.replace(/^https?:\/\//, '');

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
    const [uRes, rRes] = await Promise.all([
      fetch(`https://api.github.com/user/${GITHUB_USER_ID}`, { headers }),
      fetch(`https://api.github.com/user/${GITHUB_USER_ID}/repos?per_page=100&sort=pushed`, { headers }),
    ]);
    if (!rRes.ok) throw new Error(`HTTP ${rRes.status}`);
    const user = uRes.ok ? await uRes.json() : null;
    const repos = await rRes.json();
    if (!Array.isArray(repos)) throw new Error('Invalid payload');
    const active = repos.filter((r) => r && !r.archived && !r.disabled);
    const liveCount = active.filter((r) => r.homepage && String(r.homepage).trim()).length;
    const langs = [...new Set(active.map((r) => r.language).filter(Boolean))].slice(0, 5);
    const username = user?.login || active[0]?.owner?.login || FALLBACK_USERNAME;
    const displayName = (user?.name && String(user.name).trim()) || 'Ariel Bustillo León';
    const avatarUrl = user?.avatar_url || active[0]?.owner?.avatar_url || FALLBACK_AVATAR;
    return { username, displayName, repoCount: active.length, liveCount, langs, avatarUrl };
  } catch {
    return {
      username: FALLBACK_USERNAME,
      displayName: 'Ariel Bustillo León',
      repoCount: 8,
      liveCount: 7,
      langs: ['TypeScript', 'Astro', 'JavaScript', 'Python'],
      avatarUrl: FALLBACK_AVATAR,
    };
  }
}

async function makeMaskedAvatarIcon(sharp, rawBuf, size, radius) {
  const maskSvg = Buffer.from(
    `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="${size}" height="${size}" rx="${radius}" ry="${radius}" fill="#fff"/></svg>`,
  );
  return sharp(rawBuf)
    .resize(size, size, { fit: 'cover' })
    .composite([{ input: maskSvg, blend: 'dest-in' }])
    .png({ compressionLevel: 9 })
    .toBuffer();
}

async function prepareAvatarAndFavicons(avatarUrl) {
  const sharp = await loadSharp();
  try {
    const res = await fetch(avatarUrl);
    if (!res.ok) return null;
    const rawBuf = Buffer.from(await res.arrayBuffer());

    if (sharp) {
      // Optimized Hero avatar WebP (160x160 matching display size for instant LCP)
      const webpBuf = await sharp(rawBuf)
        .resize(160, 160, { fit: 'cover' })
        .webp({ quality: 76, effort: 6 })
        .toBuffer();
      fs.writeFileSync(path.join(publicDir, 'avatar.webp'), webpBuf);

      // Browser tab favicons built directly from the user's real GitHub profile photo (rounded square)
      const fav32 = await makeMaskedAvatarIcon(sharp, rawBuf, 32, 7);
      const fav192 = await makeMaskedAvatarIcon(sharp, rawBuf, 192, 42);
      const apple180 = await makeMaskedAvatarIcon(sharp, rawBuf, 180, 40);
      fs.writeFileSync(path.join(publicDir, 'favicon-32x32.png'), fav32);
      fs.writeFileSync(path.join(publicDir, 'favicon-192x192.png'), fav192);
      fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), apple180);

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

function buildPortfolioOgCard({ username, displayName, repoCount, liveCount, langs, avatarDataUri }) {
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
            gap: 10,
            padding: '10px 20px',
            borderRadius: 999,
            backgroundColor: 'rgba(99, 102, 241, 0.14)',
            border: '1.5px solid rgba(99, 102, 241, 0.4)',
            color: '#C7D2FE',
            fontSize: 20,
            fontWeight: 700,
          },
        },
        h('div', { style: { display: 'flex' } }, `github.com/${username}`),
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
        SITE_DISPLAY_HOST,
      ),
    ),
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
              fontSize: 64,
              fontWeight: 800,
              letterSpacing: '-0.03em',
              lineHeight: 1.06,
              color: '#FFFFFF',
            },
          },
          displayName || 'Ariel Bustillo León',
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
          'Ingeniería, plataformas web y herramientas de código abierto',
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
        h('div', { style: { color: '#34D399', display: 'flex' } }, `${liveCount} webs`),
      ),
    ),
  );
}

async function main() {
  fs.mkdirSync(publicDir, { recursive: true });

  const summary = await fetchGitHubSummary();
  const avatarDataUri = await prepareAvatarAndFavicons(summary.avatarUrl);
  const sharp = await loadSharp();
  const outPath = path.join(publicDir, 'og.png');
  const selfThumbPath = path.join(publicDir, 'thumbs', 'portfolio.webp');

  if (sharp && fs.existsSync(selfThumbPath)) {
    const pngBuffer = await sharp(selfThumbPath)
      .resize(OG_WIDTH, OG_HEIGHT, { fit: 'contain', background: '#faf9f5', kernel: sharp.kernel.lanczos3 })
      .png({ palette: true, quality: 92, compressionLevel: 9, effort: 9 })
      .toBuffer();
    fs.writeFileSync(outPath, pngBuffer);
    console.log(`[og] Generado public/og.png desde portfolio.webp (${Math.round(pngBuffer.length / 1024)} KB) + favicons de avatar + avatar.webp`);
    return;
  }

  const fonts = loadFonts();
  const vnode = buildPortfolioOgCard({ ...summary, avatarDataUri });
  const svg = await satori(vnode, { width: OG_WIDTH, height: OG_HEIGHT, fonts });
  const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: OG_WIDTH } });
  let pngBuffer = resvg.render().asPng();

  if (sharp) {
    pngBuffer = await sharp(pngBuffer)
      .png({ palette: true, quality: 92, compressionLevel: 9, effort: 9 })
      .toBuffer();
  }

  fs.writeFileSync(outPath, pngBuffer);
  console.log(`[og] Generado public/og.png (${Math.round(pngBuffer.length / 1024)} KB) + favicons de avatar + avatar.webp`);
}

main().catch((err) => {
  console.error('[og] Error generando activos:', err);
  process.exit(1);
});
