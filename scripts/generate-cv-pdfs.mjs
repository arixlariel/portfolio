#!/usr/bin/env node
/**
 * Genera en cada build los PDFs A4 doble cara del CV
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
    const cleanRel = rawPath === '/es/' ? 'es/index.html' : rawPath;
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

async function main() {
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error('No existe dist/index.html. Ejecuta astro build antes de generar los PDFs del CV.');
  }

  fs.mkdirSync(publicDir, { recursive: true });
  const { server, port } = await startDistServer();
  const browser = await launchBrowser();

  try {
    const origin = `http://127.0.0.1:${port}`;
    for (const lang of ['es', 'en']) {
      const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
      await ctx.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      const page = await ctx.newPage();
      await page.emulateMedia({ media: 'print' });
      await page.goto(`${origin}/${lang === 'es' ? 'es/' : ''}`, {
        waitUntil: 'load',
      });
      await page.evaluate(async () => {
        await Promise.all([...document.querySelectorAll('#print-cv-sheet img')].map(img => img.decode()));
        await document.fonts.ready;
      });
      const projects = page.locator(`[data-print-lang="${lang}"] .print-cv-page-2 .print-project-item`);
      if (!(await projects.first().isVisible())) {
        throw new Error(`CV ${lang}: faltan los proyectos fijados. Repite el build con acceso a GitHub.`);
      }

      const contentSized = await projects.evaluateAll(cards => cards.every(card => {
        const body = card.querySelector('.print-project-body');
        return Math.abs(card.getBoundingClientRect().bottom - body.lastElementChild.getBoundingClientRect().bottom) <= 1;
      }));
      if (!contentSized) throw new Error(`CV ${lang}: las tarjetas deben ajustarse al texto.`);

      const pages = page.locator(`[data-print-lang="${lang}"] .print-cv-page`);
      const fits = await pages.evaluateAll(sheets => sheets.length === 2 && sheets.every(sheet => {
        const footer = sheet.querySelector('.print-footer').getBoundingClientRect();
        const body = sheet.querySelector('.print-page-body').getBoundingClientRect();
        return body.bottom + 8 <= footer.top && footer.bottom <= sheet.getBoundingClientRect().bottom - 35 &&
          [...sheet.querySelectorAll('*')].every(el => !el.clientWidth || el.scrollWidth <= el.clientWidth + 1);
      }));
      if (!fits) throw new Error(`CV ${lang}: revisa el contenido y los márgenes antes de exportar.`);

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
