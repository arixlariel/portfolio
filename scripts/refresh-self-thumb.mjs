#!/usr/bin/env node
/**
 * Captura post-build la vista en vivo del propio portfolio desde ./dist
 * (a 1440x810 16:9 real) y actualiza dist/thumbs/portfolio*.webp y public/thumbs/portfolio*.webp.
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
const OUT_W = 1600;
const OUT_H = 900;
const OUT_SM_W = 800;
const OUT_SM_H = 450;
const OG_W = 1200;
const OG_H = 630;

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
    const cleanRel = rawPath === '/' ? '/' : rawPath;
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

async function main() {
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error('dist/index.html no existe; ejecuta astro build antes.');
  }
  const sharpMod = await import('sharp');
  const sharp = sharpMod.default || sharpMod;

  const { server, port } = await startDistServer();
  const baseUrl = `http://127.0.0.1:${port}/`;
  let browser = null;

  try {
    browser = await launchBrowser();
    const context = await browser.newContext({
      viewport: { width: VIEWPORT_W, height: VIEWPORT_H },
      deviceScaleFactor: 2,
      locale: 'es-ES',
    });
    const page = await context.newPage();
    await page.goto(baseUrl, { waitUntil: 'networkidle', timeout: 15000 });
    await page.evaluate(() => document.fonts?.ready).catch(() => {});
    await page.waitForTimeout(900);

    const pngBuf = await page.screenshot({ type: 'png', fullPage: false });
    const [webpBuf, webpSmBuf, ogPngBuf] = await Promise.all([
      sharp(pngBuf)
        .resize(OUT_W, OUT_H, { fit: 'cover', position: 'top', kernel: sharp.kernel.lanczos3 })
        .webp({ quality: 95, smartSubsample: false, effort: 6 })
        .toBuffer(),
      sharp(pngBuf)
        .resize(OUT_SM_W, OUT_SM_H, { fit: 'cover', position: 'top', kernel: sharp.kernel.lanczos3 })
        .webp({ quality: 92, smartSubsample: false, effort: 6 })
        .toBuffer(),
      sharp(pngBuf)
        .resize(OG_W, OG_H, { fit: 'contain', background: '#faf9f5', kernel: sharp.kernel.lanczos3 })
        .png({ palette: true, quality: 92, compressionLevel: 9, effort: 9 })
        .toBuffer(),
    ]);

    for (const dir of [distThumbsDir, publicThumbsDir]) {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'portfolio.webp'), webpBuf);
      fs.writeFileSync(path.join(dir, 'portfolio-sm.webp'), webpSmBuf);
    }
    for (const rootOut of [distDir, path.join(rootDir, 'public')]) {
      fs.writeFileSync(path.join(rootOut, 'og.png'), ogPngBuf);
    }
    await context.close();
    console.log(
      `[self-thumb] OK (${VIEWPORT_W}x${VIEWPORT_H}) -> portfolio.webp (${Math.round(webpBuf.length / 1024)} KB), og.png (${Math.round(ogPngBuf.length / 1024)} KB)`,
    );
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.warn('[self-thumb] WARN no se pudo refrescar miniatura local del portfolio:', err?.message || err);
});
