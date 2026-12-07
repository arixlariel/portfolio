#!/usr/bin/env node
/**
 * Genera en cada build los PDFs A4 doble cara del CV en estilo Aurora
 * a partir de dist/index.html (<PrintCv /> + src/data/cv.json) para ES y EN:
 *  - dist/cv-es.pdf  &  public/cv-es.pdf
 *  - dist/cv-en.pdf  &  public/cv-en.pdf
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const publicDir = path.join(rootDir, 'public');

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
  try {
    return await chromium.launch({ headless: true });
  } catch (err) {
    const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    if (fs.existsSync(macChrome)) {
      return await chromium.launch({ headless: true, executablePath: macChrome });
    }
    throw err;
  }
}

async function captureAuroraBackdrop(browser, port) {
  const ctx = await browser.newContext({ viewport: { width: 1080, height: 1527 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/portfolio/?lang=es&theme=aurora`, {
    waitUntil: 'networkidle',
  });
  await page.addStyleTag({
    content: `
      main, header, footer, command-palette, qr-modal, preview-modal, telemetry-modal, .scroll-progress-bar { display: none !important; }
      #fx-stage { position: fixed !important; inset: 0 !important; width: 1080px !important; height: 1527px !important; }
      .fx-aurora { opacity: 1 !important; }
    `,
  });
  const buf = await page.screenshot({ type: 'jpeg', quality: 78 });
  await ctx.close();
  return `data:image/jpeg;base64,${buf.toString('base64')}`;
}

async function main() {
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error('No existe dist/index.html. Ejecuta astro build antes de generar los PDFs del CV.');
  }

  fs.mkdirSync(publicDir, { recursive: true });
  const { server, port } = await startDistServer();
  const browser = await launchBrowser();

  try {
    const auroraDataUri = await captureAuroraBackdrop(browser, port);

    for (const lang of ['es', 'en']) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${port}/portfolio/?lang=${lang}&theme=aurora`, {
        waitUntil: 'networkidle',
      });
      await page.evaluate(async (src) => {
        const imgs = Array.from(document.querySelectorAll('[data-aurora-bg]'));
        await Promise.all(
          imgs.map((img) => {
            img.setAttribute('src', src);
            return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
          }),
        );
      }, auroraDataUri);
      await page.evaluate(() => document.fonts?.ready);
      await page.emulateMedia({ media: 'print' });

      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '0', right: '0', bottom: '0', left: '0' },
      });

      const pageCount = (pdfBuffer.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length;
      if (pageCount !== 2) {
        throw new Error(`Se esperaban 2 páginas A4 para cv-${lang}.pdf, pero se generaron ${pageCount}.`);
      }

      const fileName = `cv-${lang}.pdf`;
      fs.writeFileSync(path.join(distDir, fileName), pdfBuffer);
      fs.writeFileSync(path.join(publicDir, fileName), pdfBuffer);
      console.log(`[cv-pdf] Generado ${fileName} (${pageCount} páginas A4, ${Math.round(pdfBuffer.length / 1024)} KB)`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('[cv-pdf] Error generando PDFs del CV:', err);
  process.exit(1);
});
