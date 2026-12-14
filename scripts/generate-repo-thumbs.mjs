#!/usr/bin/env node
/**
 * Generador automático de miniaturas 16:9 (640x360 WebP ~15-30 KB) para cada repositorio:
 *  - Si el repo tiene `homepage` activa -> Captura real en vivo con Chromium headless (Playwright)
 *  - Si el repo no tiene `homepage` (o si la web falla al cargar) -> Carátula oscura estilo terminal con Satori + Resvg
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const thumbsDir = path.join(rootDir, 'public', 'thumbs');
const srcManifestPath = path.join(rootDir, 'src', 'data', 'preview-manifest.json');
const publicManifestPath = path.join(rootDir, 'public', 'preview-manifest.json');
const PORTFOLIO_ORIGIN = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
  'https://arixlariel.vercel.app'
)
  .replace(/\/+$/, '')
  .toLowerCase();

const GITHUB_USER_ID = 252066933;
const FALLBACK_USERNAME = 'arixlariel';
const VIEWPORT_W = 1280;
const VIEWPORT_H = 720;
const OUT_W = 1280;
const OUT_H = 720;
const OUT_SM_W = 640;
const OUT_SM_H = 360;
const FRAME_INNER_W = 1140;
const FRAME_INNER_H = 600;
const CONCURRENCY = 4;

const LANGUAGE_COLORS = {
  Astro: '#FF5D01',
  TypeScript: '#3178C6',
  JavaScript: '#F7DF1E',
  Python: '#3572A5',
  HTML: '#E34C26',
  CSS: '#663399',
  SCSS: '#C6538C',
  Shell: '#89E051',
  Rust: '#DEA584',
  Go: '#00ADD8',
  C: '#555555',
  'C++': '#F34B7D',
  Java: '#B07219',
  VHDL: '#ADB2CB',
};

function getLangColor(lang) {
  return (lang && LANGUAGE_COLORS[lang]) || '#6366F1';
}

function repoThumbSlug(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'repo';
}

function normalizeHomepage(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function cspSourceAllowsOrigin(source, targetOrigin, pageOrigin) {
  const token = String(source || '').trim().toLowerCase();
  if (!token) return false;
  if (token === "'none'") return false;
  if (token === '*') return true;
  if (token === 'https:') return targetOrigin.startsWith('https://');
  if (token === 'http:') return targetOrigin.startsWith('http://');
  if (token === "'self'") return targetOrigin === pageOrigin;
  try {
    const targetUrl = new URL(targetOrigin);
    if (token.startsWith('https://') || token.startsWith('http://')) {
      const cleaned = token.replace(/\/+$/, '');
      if (cleaned.includes('*.')) {
        const [scheme, rest] = cleaned.split('://');
        if (`${scheme}:` !== targetUrl.protocol) return false;
        const suffix = rest.slice(1); // .domain.tld
        return targetUrl.hostname.toLowerCase().endsWith(suffix);
      }
      return cleaned === targetOrigin;
    }
    if (token.startsWith('*.')) {
      return targetUrl.hostname.toLowerCase().endsWith(token.slice(1));
    }
    return token === targetUrl.hostname.toLowerCase() || token === targetUrl.host.toLowerCase();
  } catch {
    return false;
  }
}

function isBlockedByCsp(cspHeader, pageOrigin) {
  if (!cspHeader) return false;
  const directives = String(cspHeader)
    .split(/[,;]/)
    .map((part) => part.trim())
    .filter(Boolean);
  for (const dir of directives) {
    if (!/^frame-ancestors(\s|$)/i.test(dir)) continue;
    const sources = dir
      .replace(/^frame-ancestors/i, '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (sources.length === 0) return true;
    const allowed = sources.some((src) => cspSourceAllowsOrigin(src, PORTFOLIO_ORIGIN, pageOrigin));
    if (!allowed) return true;
  }
  return false;
}

async function probeEmbeddability(url) {
  const checkedAt = new Date().toISOString();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        'User-Agent': 'arixlariel-portfolio-preview-probe/1.0',
        Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
      },
      signal: controller.signal,
    });
    const finalUrl = res.url || url;
    const httpStatus = res.status;
    res.body?.cancel?.().catch(() => {});

    if (httpStatus < 200 || httpStatus >= 400) {
      return { url, finalUrl, mode: 'unavailable', httpStatus, reason: 'http-error', checkedAt };
    }

    const pageOrigin = new URL(finalUrl).origin.toLowerCase();
    const xfo = String(res.headers.get('x-frame-options') || '').trim().toLowerCase();
    if (xfo.includes('deny')) {
      return { url, finalUrl, mode: 'blocked', httpStatus, reason: 'x-frame-options', checkedAt };
    }
    if (xfo.includes('sameorigin') && pageOrigin !== PORTFOLIO_ORIGIN) {
      return { url, finalUrl, mode: 'blocked', httpStatus, reason: 'x-frame-options', checkedAt };
    }

    const csp = res.headers.get('content-security-policy');
    if (csp && isBlockedByCsp(csp, pageOrigin)) {
      return { url, finalUrl, mode: 'blocked', httpStatus, reason: 'csp-frame-ancestors', checkedAt };
    }

    return { url, finalUrl, mode: 'iframe', httpStatus, checkedAt };
  } catch {
    return { url, finalUrl: url, mode: 'unavailable', httpStatus: null, reason: 'network-error', checkedAt };
  } finally {
    clearTimeout(timer);
  }
}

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
  const mod = await import('sharp');
  sharpModule = mod.default || mod;
  return sharpModule;
}

async function fetchRepos() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'arixlariel-portfolio-thumbs',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
  }
  const res = await fetch(`https://api.github.com/user/${GITHUB_USER_ID}/repos?per_page=100&sort=pushed`, { headers });
  if (!res.ok) {
    throw new Error(`GitHub API HTTP ${res.status}`);
  }
  const json = await res.json();
  return Array.isArray(json) ? json.filter((r) => r && r.name && !r.archived && !r.disabled) : [];
}

function buildTerminalCoverVnode(repo) {
  const name = String(repo.name || 'repository');
  const owner = String(repo.owner?.login || FALLBACK_USERNAME);
  const lang = repo.language ? String(repo.language) : 'Source';
  const accent = getLangColor(lang);
  const isFork = Boolean(repo.fork);
  const shortDesc = String(repo.description || 'Código fuente disponible en GitHub.').slice(0, 110);

  return h(
    'div',
    {
      style: {
        width: VIEWPORT_W,
        height: VIEWPORT_H,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 56,
        backgroundColor: '#05070F',
        backgroundImage:
          `radial-gradient(circle at 18% 20%, ${accent}38 0%, rgba(5, 7, 15, 0) 52%), ` +
          'radial-gradient(circle at 85% 82%, rgba(99, 102, 241, 0.25) 0%, rgba(5, 7, 15, 0) 50%)',
        fontFamily: 'Plus Jakarta Sans',
      },
    },
    h(
      'div',
      {
        style: {
          width: 1120,
          height: 590,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#0B1020',
          borderRadius: 28,
          border: '2px solid rgba(148, 163, 184, 0.2)',
          overflow: 'hidden',
        },
      },
      // Window Title Bar
      h(
        'div',
        {
          style: {
            height: 64,
            padding: '0 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#0F172A',
            borderBottom: '1.5px solid rgba(148, 163, 184, 0.14)',
          },
        },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: 12 } },
          h('div', { style: { width: 15, height: 15, borderRadius: 999, backgroundColor: '#EF4444', display: 'flex' } }),
          h('div', { style: { width: 15, height: 15, borderRadius: 999, backgroundColor: '#F59E0B', display: 'flex' } }),
          h('div', { style: { width: 15, height: 15, borderRadius: 999, backgroundColor: '#10B981', display: 'flex' } }),
        ),
        h(
          'div',
          {
            style: {
              display: 'flex',
              fontSize: 21,
              fontWeight: 600,
              color: '#94A3B8',
            },
          },
          `github.com/${owner}/${name}`,
        ),
      ),
      // Terminal Content
      h(
        'div',
        {
          style: {
            flex: 1,
            padding: '44px 52px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          },
        },
        h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: 18 } },
          h(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                fontSize: 24,
                fontWeight: 700,
                color: '#38BDF8',
              },
            },
            h('div', { style: { display: 'flex', color: '#10B981' } }, '$'),
            h('div', { style: { display: 'flex' } }, `git clone https://github.com/${owner}/${name}.git`),
          ),
          h(
            'div',
            {
              style: {
                display: 'flex',
                fontSize: 64,
                fontWeight: 800,
                letterSpacing: '-0.025em',
                color: '#F8FAFC',
                marginTop: 12,
              },
            },
            name,
          ),
          h(
            'div',
            {
              style: {
                display: 'flex',
                fontSize: 26,
                fontWeight: 500,
                lineHeight: 1.4,
                color: '#94A3B8',
                maxWidth: 960,
              },
            },
            shortDesc,
          ),
        ),
        // Bottom Status Strip
        h(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: 24,
              borderTop: '1.5px solid rgba(148, 163, 184, 0.14)',
            },
          },
          h(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '10px 22px',
                borderRadius: 999,
                backgroundColor: 'rgba(30, 41, 59, 0.85)',
                border: '1.5px solid rgba(148, 163, 184, 0.25)',
                color: '#F1F5F9',
                fontSize: 22,
                fontWeight: 700,
              },
            },
            h('div', {
              style: {
                width: 14,
                height: 14,
                borderRadius: 999,
                backgroundColor: accent,
                display: 'flex',
              },
            }),
            h('div', { style: { display: 'flex' } }, lang),
          ),
          h(
            'div',
            {
              style: {
                display: 'flex',
                fontSize: 21,
                fontWeight: 700,
                color: isFork ? '#C084FC' : '#64748B',
              },
            },
            isFork ? 'FORK · CÓDIGO FUENTE' : 'REPOSITORIO DE CÓDIGO',
          ),
        ),
      ),
    ),
  );
}

function buildStudioFrameSvg(label) {
  const safeLabel = String(label || 'project.web').slice(0, 48).replace(/[<>&"']/g, '');
  return Buffer.from(
    `<svg width="${OUT_W}" height="${OUT_H}" viewBox="0 0 ${OUT_W} ${OUT_H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
      <circle cx="3" cy="3" r="1.4" fill="#111114" fill-opacity="0.08"/>
    </pattern>
  </defs>
  <rect width="${OUT_W}" height="${OUT_H}" fill="#FAF9F5"/>
  <rect width="${OUT_W}" height="${OUT_H}" fill="url(#dots)"/>
  <rect x="78" y="48" width="1140" height="642" rx="20" fill="#111114"/>
  <rect x="68" y="38" width="1140" height="642" rx="20" fill="#FFFFFF" stroke="#111114" stroke-width="4"/>
  <path d="M70 58 Q70 40 88 40 L1188 40 Q1206 40 1206 58 L1206 80 L70 80 Z" fill="#FFE600"/>
  <line x1="68" y1="80" x2="1208" y2="80" stroke="#111114" stroke-width="3.5"/>
  <circle cx="102" cy="60" r="7" fill="#FF4D4D" stroke="#111114" stroke-width="2.5"/>
  <circle cx="128" cy="60" r="7" fill="#FFFFFF" stroke="#111114" stroke-width="2.5"/>
  <circle cx="154" cy="60" r="7" fill="#00E5FF" stroke="#111114" stroke-width="2.5"/>
  <text x="638" y="65" text-anchor="middle" font-family="monospace" font-size="16" font-weight="700" fill="#111114">${safeLabel}</text>
</svg>`,
  );
}

const ROUNDED_BOTTOM_MASK = Buffer.from(
  `<svg width="${FRAME_INNER_W}" height="${FRAME_INNER_H}" viewBox="0 0 ${FRAME_INNER_W} ${FRAME_INNER_H}" xmlns="http://www.w3.org/2000/svg">
  <path d="M0 0 H${FRAME_INNER_W} V${FRAME_INNER_H - 16} Q${FRAME_INNER_W} ${FRAME_INNER_H} ${FRAME_INNER_W - 16} ${FRAME_INNER_H} H16 Q0 ${FRAME_INNER_H} 0 ${FRAME_INNER_H - 16} Z" fill="#fff"/>
</svg>`,
);

async function renderFramedThumbnails(sharp, sourceBuf, label, outPath, outSmPath) {
  const innerShot = await sharp(sourceBuf)
    .resize(FRAME_INNER_W, FRAME_INNER_H, { fit: 'cover', position: 'top', kernel: sharp.kernel.lanczos3 })
    .modulate({ saturation: 1.15, brightness: 1.01 })
    .sharpen({ sigma: 0.7, m1: 0.9, m2: 1.6 })
    .png()
    .toBuffer();

  const maskedInner = await sharp(innerShot)
    .composite([{ input: ROUNDED_BOTTOM_MASK, blend: 'dest-in' }])
    .png()
    .toBuffer();

  const framedPng = await sharp(buildStudioFrameSvg(label))
    .composite([{ input: maskedInner, left: 68, top: 80 }])
    .png()
    .toBuffer();

  const [webpBuf, webpSmBuf] = await Promise.all([
    sharp(framedPng)
      .webp({ nearLossless: true, quality: 92, effort: 6 })
      .toBuffer(),
    sharp(framedPng)
      .resize(OUT_SM_W, OUT_SM_H, { kernel: sharp.kernel.lanczos3 })
      .sharpen({ sigma: 0.45 })
      .webp({ nearLossless: true, quality: 90, effort: 6 })
      .toBuffer(),
  ]);

  fs.writeFileSync(outPath, webpBuf);
  fs.writeFileSync(outSmPath, webpSmBuf);
  return webpBuf.length;
}

async function renderTerminalFallback(repo, fonts, outPath, outSmPath) {
  const sharp = await loadSharp();
  const vnode = buildTerminalCoverVnode(repo);
  const svg = await satori(vnode, { width: VIEWPORT_W, height: VIEWPORT_H, fonts });
  const resvg = new Resvg(svg, { fitTo: { mode: 'width', value: VIEWPORT_W } });
  const pngBuf = resvg.render().asPng();
  const label = `${repoThumbSlug(repo.name)}.git`;
  return renderFramedThumbnails(sharp, pngBuf, label, outPath, outSmPath);
}

async function captureWebScreenshot(browser, url, outPath, outSmPath, forcedTheme = null) {
  const sharp = await loadSharp();
  const context = await browser.newContext({
    viewport: { width: VIEWPORT_W, height: VIEWPORT_H },
    deviceScaleFactor: 2,
    colorScheme: 'dark',
    locale: 'es-ES',
    ignoreHTTPSErrors: true,
  });
  if (forcedTheme) {
    await context.addInitScript((themeId) => {
      try {
        localStorage.setItem('arixlariel-portfolio-style', themeId);
      } catch {}
    }, forcedTheme);
  }
  const page = await context.newPage();

  try {
    const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
    if (!resp || resp.status() >= 400) {
      throw new Error(`HTTP ${resp ? resp.status() : 'NO_RESPONSE'}`);
    }
    await page.waitForLoadState('load', { timeout: 7000 }).catch(() => {});
    await page.evaluate(() => document.fonts?.ready).catch(() => {});
    await page.waitForTimeout(forcedTheme ? 1400 : 1100);

    const pngBuf = await page.screenshot({ type: 'png', fullPage: false });
    let label = 'project.web';
    try {
      label = new URL(url).hostname.replace(/^www\./, '');
    } catch {}
    return await renderFramedThumbnails(sharp, pngBuf, label, outPath, outSmPath);
  } finally {
    await context.close();
  }
}

async function main() {
  const skipSelfLiveCapture = process.argv.includes('--skip-self');
  fs.mkdirSync(thumbsDir, { recursive: true });
  const fonts = loadFonts();
  const repos = await fetchRepos();

  let browser = null;
  try {
    const pw = await import('playwright');
    try {
      browser = await pw.chromium.launch({ headless: true });
    } catch (innerErr) {
      const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
      if (fs.existsSync(macChrome)) {
        browser = await pw.chromium.launch({ executablePath: macChrome, headless: true });
      } else {
        throw innerErr;
      }
    }
  } catch (err) {
    console.warn('[thumbs] Playwright no disponible, usando carátulas Satori de respaldo:', err?.message || err);
  }

  let cursor = 0;
  const manifestEntries = {};

  async function worker() {
    while (cursor < repos.length) {
      const repo = repos[cursor++];
      const slug = repoThumbSlug(repo.name);
      const isSelfPortfolio = String(repo.name || '').toLowerCase() === 'portfolio';
      const outPath = path.join(thumbsDir, `${slug}.webp`);
      const outSmPath = path.join(thumbsDir, `${slug}-sm.webp`);
      const homepage = normalizeHomepage(repo.homepage);

      if (homepage) {
        if (isSelfPortfolio) {
          manifestEntries[slug] = {
            slug,
            url: homepage,
            finalUrl: homepage,
            mode: 'blocked',
            httpStatus: 200,
            reason: 'self-portfolio',
            checkedAt: new Date().toISOString(),
          };
        } else {
          const probe = await probeEmbeddability(homepage);
          manifestEntries[slug] = { slug, ...probe };
          console.log(
            `[probe] ${probe.mode.toUpperCase().padEnd(11)} ${repo.name} (${probe.finalUrl})` +
              `${probe.reason ? ` [${probe.reason}]` : ''}`,
          );
        }
      }

      if (homepage && browser && !(skipSelfLiveCapture && isSelfPortfolio)) {
        try {
          if (isSelfPortfolio) {
            const japonOutPath = path.join(thumbsDir, 'portfolio-japon.webp');
            const japonOutSmPath = path.join(thumbsDir, 'portfolio-japon-sm.webp');
            const [bytesAurora, bytesJapon] = await Promise.all([
              captureWebScreenshot(browser, homepage, outPath, outSmPath, 'aurora'),
              captureWebScreenshot(browser, homepage, japonOutPath, japonOutSmPath, 'japon'),
            ]);
            console.log(
              `[thumbs] LIVE  ${repo.name} (${homepage}) -> aurora (${Math.round(bytesAurora / 1024)} KB) + japon (${Math.round(bytesJapon / 1024)} KB)`,
            );
          } else {
            const bytes = await captureWebScreenshot(browser, homepage, outPath, outSmPath);
            console.log(`[thumbs] LIVE  ${repo.name} (${homepage}) -> ${slug}.webp (${Math.round(bytes / 1024)} KB)`);
          }
          continue;
        } catch (err) {
          console.warn(`[thumbs] WARN  ${repo.name} falló captura en vivo (${err?.message || err}), generando carátula terminal`);
        }
      }

      const bytes = await renderTerminalFallback(repo, fonts, outPath, outSmPath);
      if (isSelfPortfolio) {
        fs.copyFileSync(outPath, path.join(thumbsDir, 'portfolio-japon.webp'));
        fs.copyFileSync(outSmPath, path.join(thumbsDir, 'portfolio-japon-sm.webp'));
      }
      console.log(`[thumbs] CODE  ${repo.name} -> ${slug}.webp (${Math.round(bytes / 1024)} KB)`);
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, repos.length || 1) }, () => worker()));

  if (browser) {
    await browser.close();
  }

  const sortedEntries = Object.fromEntries(
    Object.keys(manifestEntries)
      .sort()
      .map((k) => [k, manifestEntries[k]]),
  );
  const manifestPayload = JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      origin: PORTFOLIO_ORIGIN,
      entries: sortedEntries,
    },
    null,
    2,
  ) + '\n';

  fs.mkdirSync(path.dirname(srcManifestPath), { recursive: true });
  fs.mkdirSync(path.dirname(publicManifestPath), { recursive: true });
  fs.writeFileSync(srcManifestPath, manifestPayload, 'utf8');
  fs.writeFileSync(publicManifestPath, manifestPayload, 'utf8');
  const iframeCount = Object.values(sortedEntries).filter((e) => e.mode === 'iframe').length;
  console.log(
    `[thumbs] OK: ${repos.length} miniaturas WebP generadas en public/thumbs/ | preview-manifest: ${iframeCount}/${Object.keys(sortedEntries).length} embeddables`,
  );
}

main().catch((err) => {
  console.error('[thumbs] Error fatal generando miniaturas:', err);
  process.exit(1);
});
