#!/usr/bin/env node
/**
 * Captura post-build las vistas en vivo del propio portfolio desde ./dist
 * (en estilos Aurora y Japón, a 1440x810 16:9 real sin saltos ni botones rotos)
 * y actualiza tanto dist/thumbs/ como public/thumbs/.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const distThumbsDir = path.join(distDir, 'thumbs');
const publicThumbsDir = path.join(rootDir, 'public', 'thumbs');

const VIEWPORT_W = 1440;
const VIEWPORT_H = 810;
const OUT_W = 640;
const OUT_H = 360;
const OUT_SM_W = 320;
const OUT_SM_H = 180;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
};

function startDistServer() {
  const server = http.createServer((req, res) => {
    const rawPath = (req.url || '/').split('?')[0];
    const cleanRel = rawPath.replace(/^\/portfolio(?=\/|$)/, '') || '/';
    let target = path.join(distDir, cleanRel === '/' ? 'index.html' : cleanRel);
    if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
      target = path.join(distDir, 'index.html');
    }
    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(target).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: typeof addr === 'object' && addr ? addr.port : 4321 });
    });
  });
}

async function launchBrowser() {
  const pw = await import('playwright');
  try {
    return await pw.chromium.launch({ headless: true });
  } catch (err) {
    const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    if (fs.existsSync(macChrome)) {
      return await pw.chromium.launch({ executablePath: macChrome, headless: true });
    }
    throw err;
  }
}

async function captureTheme(browser, sharp, baseUrl, themeId, outName) {
  const context = await browser.newContext({
    viewport: { width: VIEWPORT_W, height: VIEWPORT_H },
    deviceScaleFactor: 1,
    colorScheme: 'dark',
    locale: 'es-ES',
  });
  await context.addInitScript((id) => {
    try {
      localStorage.setItem('arixlariel-portfolio-style', id);
    } catch {}
  }, themeId);

  const page = await context.newPage();
  try {
    await page.goto(baseUrl, { waitUntil: 'networkidle', timeout: 15000 });
    if (themeId === 'japon') {
      await page.waitForFunction(() => document.fonts.check('700 24px "Shippori Mincho"'), { timeout: 5000 }).catch(() => {});
    }
    await page.evaluate(() => document.fonts?.ready).catch(() => {});
    await page.waitForTimeout(750);

    const pngBuf = await page.screenshot({ type: 'png', fullPage: false });
    const [webpBuf, webpSmBuf] = await Promise.all([
      sharp(pngBuf).resize(OUT_W, OUT_H, { fit: 'cover', position: 'top' }).webp({ quality: 75, effort: 6 }).toBuffer(),
      sharp(pngBuf).resize(OUT_SM_W, OUT_SM_H, { fit: 'cover', position: 'top' }).webp({ quality: 74, effort: 6 }).toBuffer(),
    ]);

    for (const dir of [distThumbsDir, publicThumbsDir]) {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${outName}.webp`), webpBuf);
      fs.writeFileSync(path.join(dir, `${outName}-sm.webp`), webpSmBuf);
    }
    return webpBuf.length;
  } finally {
    await context.close();
  }
}

async function main() {
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error('dist/index.html no existe; ejecuta astro build antes.');
  }
  const sharpMod = await import('sharp');
  const sharp = sharpMod.default || sharpMod;

  const { server, port } = await startDistServer();
  const baseUrl = `http://127.0.0.1:${port}/portfolio/`;
  let browser = null;

  try {
    browser = await launchBrowser();
    await captureTheme(browser, sharp, baseUrl, 'aurora', 'portfolio');
    const japonBytes = await captureTheme(browser, sharp, baseUrl, 'japon', 'portfolio-japon');
    const auroraBytes = await captureTheme(browser, sharp, baseUrl, 'aurora', 'portfolio');
    console.log(
      `[self-thumb] OK (${VIEWPORT_W}x${VIEWPORT_H}) -> aurora (${Math.round(auroraBytes / 1024)} KB), japon (${Math.round(japonBytes / 1024)} KB)`,
    );
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.warn('[self-thumb] WARN no se pudo refrescar miniatura local del portfolio:', err?.message || err);
});
