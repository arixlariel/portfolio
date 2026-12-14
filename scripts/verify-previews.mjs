#!/usr/bin/env node
/**
 * Suite E2E Playwright para verificar el Studio Portfolio + Previews Interactivas 1:1:
 *  - Verifica dist/preview-manifest.json
 *  - Verifica Knockout Card (entrada derecha, expulsión izquierda, regreso con ← Volver)
 *  - Verifica sección Quickies (#quickies) y traducción ES/EN
 *  - Verifica fundido a negro silencioso en Contact (#contact -> body.is-quiet)
 *  - Verifica CV Dialog nativo (<dialog closedby="any">)
 *  - Valida PreviewModal 1:1 en Desktop (1440x900), Adaptive Fit (1510x860), Laptop (1280x720) y Mobile (390x844)
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const captureDir = (process.env.PREVIEW_CAPTURE_DIR || '').trim();
const LIVE_NETWORK = process.env.PREVIEW_LIVE_NETWORK === '1';

function sanitizeAnnotation(value) {
  return String(value ?? '')
    .replace(/%/g, '%25')
    .replace(/\r/g, '%0D')
    .replace(/\n/g, '%0A')
    .slice(0, 700);
}

function buildFixtureHtml(slug, targetUrl) {
  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Fixture Preview — ${slug}</title>
    <style>
      * { box-sizing: border-box; }
      body { margin: 0; min-height: 150vh; font-family: system-ui, sans-serif; background: #0b1224; color: #f8fafc; padding: 24px; }
      .card { max-width: 720px; margin: 0 auto; padding: 20px; border-radius: 14px; border: 1px solid rgba(148,163,184,0.25); background: #111a33; }
    </style>
  </head>
  <body>
    <main class="card">
      <h1>${slug}</h1>
      <p>${targetUrl}</p>
    </main>
  </body>
</html>`;
}

async function setupDeterministicRoutes(context, embeddableEntries) {
  const state = { simulateOffline: false };
  if (LIVE_NETWORK) return state;

  const entryByUrl = new Map();
  for (const entry of embeddableEntries) {
    if (entry.url) entryByUrl.set(entry.url, entry);
    if (entry.finalUrl) entryByUrl.set(entry.finalUrl, entry);
  }

  await context.route('**/*', async (route) => {
    const reqUrl = route.request().url();
    if (reqUrl.startsWith('http://127.0.0.1:') || reqUrl.startsWith('http://localhost:') || reqUrl === 'about:blank') {
      return route.continue();
    }
    if (state.simulateOffline) {
      return route.abort('internetdisconnected');
    }
    const matched = entryByUrl.get(reqUrl) || embeddableEntries.find((e) => reqUrl.startsWith(e.finalUrl || e.url));
    if (matched) {
      return route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: buildFixtureHtml(matched.slug, reqUrl),
      });
    }
    return route.abort();
  });

  return state;
}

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

async function maybeShot(page, name) {
  if (!captureDir) return;
  fs.mkdirSync(captureDir, { recursive: true });
  await page.screenshot({ path: path.join(captureDir, `${name}.png`) });
}

async function readPreviewMetrics(page) {
  return page.evaluate(() => {
    const html = document.documentElement;
    const dlg = document.querySelector('[data-preview-dialog]');
    const wrap = dlg?.querySelector('[data-preview-frame-wrap]');
    const stage = dlg?.querySelector('[data-preview-stage]');
    const iframe = dlg?.querySelector('iframe.preview-iframe');
    const loader = dlg?.querySelector('[data-preview-loader]');
    const fallback = dlg?.querySelector('[data-preview-fallback]');
    const switcher = dlg?.querySelector('[role="group"][aria-label="Viewport"]');
    const rect = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { w: r.width, h: r.height, x: r.x, y: r.y };
    };
    return {
      isPreviewOpenClass: html.classList.contains('is-preview-open'),
      dialogOpen: Boolean(dlg?.open),
      mode: wrap?.getAttribute('data-viewport-mode') || null,
      desktopResText: dlg?.querySelector('[data-preview-desktop-res]')?.textContent?.trim() || '',
      loaderHidden: Boolean(loader?.hidden),
      fallbackHidden: Boolean(fallback?.hidden),
      switcherVisible: switcher ? getComputedStyle(switcher).display !== 'none' : false,
      iframeCount: dlg ? dlg.querySelectorAll('iframe').length : 0,
      iframeLoadedClass: Boolean(iframe?.classList.contains('is-loaded')),
      iframeTransform: iframe ? getComputedStyle(iframe).transform : null,
      iframeLayoutH: iframe ? iframe.offsetHeight : 0,
      dlgRect: rect(dlg),
      stageRect: rect(stage),
      iframeRect: rect(iframe),
    };
  });
}

async function openProjectPreview(page, repoNameMatch) {
  const row = page.locator('[data-work-row]').filter({ hasText: repoNameMatch }).first();
  await row.scrollIntoViewIfNeeded();
  await row.click();
  await page.waitForSelector('#knockout-card.is-open', { timeout: 4000 });
  await page.waitForTimeout(260);
  const previewBtn = page.locator('#ko-preview:not([hidden])');
  await previewBtn.click();
  await page.waitForSelector('[data-preview-dialog][open] iframe.preview-iframe.is-loaded', { timeout: 14000 });
  await page.waitForTimeout(260);
}

async function closePreviewAndKnockout(page) {
  await page.locator('[data-preview-close]').click();
  await page.waitForTimeout(260);
  await page.locator('#ko-back').click();
  await page.waitForTimeout(260);
}

async function main() {
  const manifestPath = path.join(distDir, 'preview-manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'dist/preview-manifest.json must exist');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const embeddableEntries = Object.values(manifest.entries || {}).filter((e) => e.mode === 'iframe');
  assert.ok(embeddableEntries.length > 0, 'Expected at least 1 embeddable entry in preview-manifest.json');
  console.log(`[verify-previews] Manifest loaded (${embeddableEntries.length} embeddable entries)`);

  const { server, port } = await startDistServer();
  const baseUrl = `http://127.0.0.1:${port}/`;
  let browser = null;

  try {
    browser = await launchBrowser();

    // 1. DESKTOP (1440x900): Full Studio Flow (Knockout, Preview 1:1, Quickies, Quiet Contact, ES/EN, CV Dialog, Offline+Retry)
    {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const routeState = await setupDeterministicRoutes(context, embeddableEntries);
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(`${err.message} (${page.url()})`));

      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      const heroLineGap = await page.evaluate(() => {
        const spans = document.querySelectorAll('.hero-title > span');
        if (spans.length < 2) return -1;
        return spans[1].getBoundingClientRect().top - spans[0].getBoundingClientRect().bottom;
      });
      assert.ok(heroLineGap >= 8, `Expected clean vertical gap between ARIEL BUSTILLO and LEÓN (>=8px), got ${heroLineGap.toFixed(1)}px`);
      await maybeShot(page, 'desktop-hero');

      // Psychedelic cursor canvas guard: orbit around cursor, dodge clickable buttons, smooth scroll color
      assert.equal(await page.locator('#psychedelic-cursor').count(), 1, 'Expected #psychedelic-cursor canvas');
      await page.mouse.move(480, 320);
      await page.mouse.move(540, 360, { steps: 6 });
      await page.waitForFunction(
        () => {
          const c = document.getElementById('psychedelic-cursor');
          if (!c?.dataset.eyeX) return false;
          return Math.hypot(Number(c.dataset.eyeX) - 540, Number(c.dataset.eyeY) - 360) >= 26;
        },
        undefined,
        { timeout: 6000 },
      );
      const orbitMetrics = await page.evaluate(() => {
        const c = document.getElementById('psychedelic-cursor');
        return {
          eyeX: Number(c?.dataset.eyeX ?? NaN),
          eyeY: Number(c?.dataset.eyeY ?? NaN),
          bodyColor: c?.dataset.bodyColor || '',
        };
      });
      const orbitDist = Math.hypot(orbitMetrics.eyeX - 540, orbitMetrics.eyeY - 360);
      assert.ok(orbitDist >= 26, `Expected psychedelic eye to orbit pointer (>=26px away), got ${orbitDist.toFixed(1)}px`);
      await maybeShot(page, 'desktop-cursor-orbit');

      // Move directly over CV button and verify eye flees away from the clickable rect
      const cvBtnBox = await page.locator('.hud-cv-btn').boundingBox();
      assert.ok(cvBtnBox, 'Expected .hud-cv-btn boundingBox');
      await page.mouse.move(cvBtnBox.x + cvBtnBox.width / 2, cvBtnBox.y + cvBtnBox.height / 2, { steps: 8 });
      await page.waitForFunction(
        () => document.getElementById('psychedelic-cursor')?.dataset.dodging === '1',
        undefined,
        { timeout: 6000 },
      );
      const dodgeMetrics = await page.evaluate(() => {
        const c = document.getElementById('psychedelic-cursor');
        return {
          eyeX: Number(c?.dataset.eyeX ?? NaN),
          eyeY: Number(c?.dataset.eyeY ?? NaN),
          dodging: c?.dataset.dodging || '0',
        };
      });
      assert.equal(dodgeMetrics.dodging, '1', 'Expected psychedelic eye to dodge when hovering clickable CV button');
      const insideCvBtn =
        dodgeMetrics.eyeX >= cvBtnBox.x &&
        dodgeMetrics.eyeX <= cvBtnBox.x + cvBtnBox.width &&
        dodgeMetrics.eyeY >= cvBtnBox.y &&
        dodgeMetrics.eyeY <= cvBtnBox.y + cvBtnBox.height;
      assert.equal(insideCvBtn, false, 'Psychedelic eye center must not sit on top of clickable CV button');
      await maybeShot(page, 'desktop-cursor-dodge');

      // Screen-edge collision behaves like a button + anti-loop stability check
      await page.mouse.move(14, 360, { steps: 6 });
      await page.waitForFunction(
        () => document.getElementById('psychedelic-cursor')?.dataset.dodging === '1',
        undefined,
        { timeout: 6000 },
      );
      const edgeInitial = await page.evaluate(() => {
        const c = document.getElementById('psychedelic-cursor');
        return {
          eyeX: Number(c?.dataset.eyeX ?? NaN),
          bounceCount: Number(c?.dataset.bounceCount ?? 0),
        };
      });
      assert.ok(edgeInitial.eyeX >= 28, `Expected psychedelic eye to stay clear of left viewport edge (>=28px), got ${edgeInitial.eyeX}`);
      await page.waitForTimeout(650);
      const edgeSettledBounces = await page.evaluate(() =>
        Number(document.getElementById('psychedelic-cursor')?.dataset.bounceCount ?? 0),
      );
      assert.ok(
        edgeSettledBounces - edgeInitial.bounceCount <= 1,
        `Alien must not enter infinite bounce loop near screen edge (delta=${edgeSettledBounces - edgeInitial.bounceCount})`,
      );

      // Rapid multi-click -> Super-Star transformation check
      // Dispatch rapid mouse pointerdown bursts in-page so slow Linux software WebGL frames cannot stretch CDP RTTs past the 1500ms window
      await page.mouse.move(480, 340);
      await page.evaluate(() => {
        for (let ci = 0; ci < 5; ci++) {
          document.body.dispatchEvent(
            new PointerEvent('pointerdown', {
              pointerType: 'mouse',
              clientX: 480,
              clientY: 340,
              bubbles: true,
            }),
          );
        }
      });
      await page.waitForFunction(
        () => document.getElementById('psychedelic-cursor')?.dataset.specialMode === 'superstar',
        undefined,
        { timeout: 6000 },
      );
      const superMode = await page.evaluate(() => document.getElementById('psychedelic-cursor')?.dataset.specialMode);
      assert.equal(superMode, 'superstar', '5 rapid clicks must trigger superstar transformation');
      await maybeShot(page, 'desktop-cursor-superstar');

      // Vigorous mouse shake -> Dizzy spiral-eye transformation check
      // Dispatch rapid mouse PointerEvents in-page so slow Linux software WebGL frames cannot stretch inter-move CDP RTTs past the 1150ms shake window
      await page.evaluate(() => {
        for (let si = 0; si < 9; si++) {
          document.body.dispatchEvent(
            new PointerEvent('pointermove', {
              pointerType: 'mouse',
              clientX: si % 2 === 0 ? 400 : 640,
              clientY: 350,
              bubbles: true,
            }),
          );
        }
      });
      await page.waitForFunction(
        () => document.getElementById('psychedelic-cursor')?.dataset.specialMode === 'dizzy',
        undefined,
        { timeout: 6000 },
      );
      const dizzyMode = await page.evaluate(() => document.getElementById('psychedelic-cursor')?.dataset.specialMode);
      assert.equal(dizzyMode, 'dizzy', 'Vigorous mouse shake must trigger dizzy spiral transformation');
      await maybeShot(page, 'desktop-cursor-dizzy');

      // HUD geometry + WCAG 2.5.3 + ES/EN sizing & dual-color thumb check
      const langAria = await page.locator('[data-lang-toggle]').getAttribute('aria-label');
      assert.ok(langAria && langAria.includes('ES / EN'), `Expected lang toggle aria-label to include "ES / EN", got: ${langAria}`);
      const hudMetrics = await page.evaluate(() => {
        const brand = document.querySelector('.hud-brand')?.getBoundingClientRect();
        const lang = document.querySelector('[data-lang-toggle]')?.getBoundingClientRect();
        const cv = document.querySelector('.hud-cv-btn')?.getBoundingClientRect();
        const thumb = document.querySelector('.lang-slider-thumb');
        const thumbBgEs = thumb ? getComputedStyle(thumb).backgroundColor : '';
        const overflowX = document.documentElement.scrollWidth > document.documentElement.clientWidth;
        return { brand, lang, cv, thumbBgEs, overflowX, vw: window.innerWidth };
      });
      assert.equal(hudMetrics.overflowX, false, 'Desktop must have zero horizontal overflow');
      assert.ok(hudMetrics.lang && hudMetrics.cv && hudMetrics.brand, 'Expected all HUD controls to render');
      assert.ok(hudMetrics.lang.height >= 38, `Expected ES/EN height >= 38px, got ${hudMetrics.lang.height}`);
      assert.ok(hudMetrics.lang.width >= 96, `Expected ES/EN width >= 96px, got ${hudMetrics.lang.width}`);
      assert.ok(
        Math.abs(hudMetrics.lang.height - hudMetrics.cv.height) <= 2,
        `Expected ES/EN height (${hudMetrics.lang.height}) to match CV height (${hudMetrics.cv.height})`,
      );
      assert.ok(hudMetrics.brand.right < hudMetrics.lang.left, 'Brand and ES/EN controls must not overlap');
      assert.ok(hudMetrics.lang.right < hudMetrics.cv.left, 'ES/EN and CV controls must not overlap');
      assert.ok(hudMetrics.cv.right <= hudMetrics.vw, 'CV button must stay inside viewport');

      // Toggle ES -> EN at top and capture + assert thumb color changes and liquid-glass brand DOM stays intact
      await page.locator('[data-lang-toggle]').click();
      await page.waitForTimeout(340);
      const hudEnMetrics = await page.evaluate(() => {
        const thumb = document.querySelector('.lang-slider-thumb');
        return {
          thumbBgEn: thumb ? getComputedStyle(thumb).backgroundColor : '',
          brandHasSurface: Boolean(document.querySelector('.hud-brand .hud-brand-surface')),
          brandStars: document.querySelectorAll('.hud-brand .hud-brand-star').length,
        };
      });
      assert.notEqual(hudEnMetrics.thumbBgEn, hudMetrics.thumbBgEs, 'ES/EN slider thumb must change color per side');
      assert.equal(hudEnMetrics.brandHasSurface, true, 'Brand liquid-glass surface must survive i18n switch');
      assert.equal(hudEnMetrics.brandStars, 2, 'Brand Y2K chrome stars must survive i18n switch');
      await maybeShot(page, 'desktop-hero-en');
      // Switch back to ES for remaining flow
      await page.locator('[data-lang-toggle]').click();
      await page.waitForTimeout(260);

      // Works Knockout animation + inert accessibility + createdAt desc order + countdown numbering + alien ignores project rows
      const rowsCount = await page.locator('[data-work-row]').count();
      assert.ok(rowsCount >= 5, `Expected at least 5 project rows, got ${rowsCount}`);
      const closedInert = await page.locator('#knockout-card').evaluate((el) => el.inert);
      assert.equal(closedInert, true, '#knockout-card must be inert while closed (aria-hidden-focus guard)');

      const worksOrder = await page.evaluate(() =>
        Array.from(document.querySelectorAll('[data-work-row]')).map((el) => ({
          idxText: el.querySelector('.row-idx')?.textContent?.trim() || '',
          createdAt: el.getAttribute('data-created-at') || '',
        })),
      );
      const expectedNums = Array.from({ length: worksOrder.length }, (_, i) =>
        String(worksOrder.length - i).padStart(2, '0'),
      );
      assert.deepEqual(
        worksOrder.map((w) => w.idxText),
        expectedNums,
        `Project numbers must count down newest-first like pinboard (${expectedNums.join(', ')})`,
      );
      for (let wi = 0; wi < worksOrder.length - 1; wi++) {
        const curTs = Date.parse(worksOrder[wi].createdAt);
        const nextTs = Date.parse(worksOrder[wi + 1].createdAt);
        assert.ok(
          Number.isFinite(curTs) && Number.isFinite(nextTs) && curTs >= nextTs,
          `Projects must be sorted by GitHub createdAt descending (${worksOrder[wi].createdAt} >= ${worksOrder[wi + 1].createdAt})`,
        );
      }

      // Alien must NOT collide with project rows
      const firstRow = page.locator('[data-work-row]').first();
      await firstRow.scrollIntoViewIfNeeded();
      const firstRowBox = await firstRow.boundingBox();
      assert.ok(firstRowBox, 'Expected first project row boundingBox');
      const rowCx = firstRowBox.x + firstRowBox.width / 2;
      const rowCy = firstRowBox.y + firstRowBox.height / 2;
      await page.mouse.move(rowCx, rowCy, { steps: 8 });
      await page.waitForFunction(
        ([rx, ry]) => {
          const c = document.getElementById('psychedelic-cursor');
          if (!c?.dataset.eyeX) return false;
          return Math.hypot(Number(c.dataset.eyeX) - rx, Number(c.dataset.eyeY) - ry) < 130;
        },
        [rowCx, rowCy],
        { timeout: 6000 },
      );
      const rowDodging = await page.evaluate(() => document.getElementById('psychedelic-cursor')?.dataset.dodging || '0');
      assert.equal(rowDodging, '0', 'Psychedelic alien must NOT collide with project rows');
      await maybeShot(page, 'desktop-works');

      const firstEmbedSlug = embeddableEntries.find((e) => e.slug !== 'dr8p')?.slug || embeddableEntries[0].slug;
      const targetRow = page.locator('[data-work-row]').filter({ hasText: new RegExp(firstEmbedSlug, 'i') }).first();
      await targetRow.scrollIntoViewIfNeeded();
      await targetRow.click();
      await page.waitForSelector('#knockout-card.is-open', { timeout: 4000 });
      await page.waitForTimeout(350);

      const knockedCount = await page.locator('[data-work-row].is-knocked').count();
      assert.ok(knockedCount >= 1, `Expected overlapping rows to be knocked out, got ${knockedCount}`);
      await maybeShot(page, 'desktop-knockout');

      // Clicking outside Knockout Card must dismiss it and return all rows
      await page.locator('#works-heading').click();
      await page.waitForFunction(
        () => !document.getElementById('knockout-card')?.classList.contains('is-open'),
        undefined,
        { timeout: 4000 },
      );
      assert.equal(await page.locator('[data-work-row].is-knocked').count(), 0, 'Outside click must dismiss Knockout Card and restore rows');

      // Reopen Knockout Card to test PreviewModal 1:1
      await targetRow.click();
      await page.waitForSelector('#knockout-card.is-open', { timeout: 4000 });
      await page.waitForTimeout(260);

      // Open Interactive Preview 1:1 from Knockout Card
      await page.locator('#ko-preview:not([hidden])').click();
      await page.waitForSelector('[data-preview-dialog][open] iframe.preview-iframe.is-loaded', { timeout: 14000 });
      await page.waitForTimeout(260);

      const m = await readPreviewMetrics(page);
      assert.equal(m.dialogOpen, true);
      assert.equal(m.isPreviewOpenClass, true);
      assert.equal(m.iframeLoadedClass, true);
      assert.equal(m.loaderHidden, true);
      assert.equal(m.fallbackHidden, true);
      assert.equal(m.iframeTransform, 'none');
      assert.ok(m.iframeRect.w >= 1400, `Desktop 1440 iframe width (${m.iframeRect.w}) must be >= 1400px`);

      // Switch to Mobile 390px device frame & back
      await page.locator('[data-preview-mode="mobile"]').click();
      await page.waitForTimeout(280);
      const mMob = await readPreviewMetrics(page);
      assert.equal(mMob.mode, 'mobile');
      assert.ok(Math.abs(mMob.iframeRect.w - 390) <= 2, `Expected 390px mobile frame, got ${mMob.iframeRect.w}`);
      await page.locator('[data-preview-mode="desktop"]').click();
      await page.waitForTimeout(220);

      // Reload check
      await page.locator('[data-preview-reload]').click();
      await page.waitForSelector('[data-preview-dialog][open] iframe.preview-iframe.is-loaded', { timeout: 14000 });

      // Light-dismiss check: clicking outside PreviewModal (on backdrop edge) must close it without closing Knockout Card
      await page.mouse.click(4, 4);
      await page.waitForFunction(
        () => !document.querySelector('[data-preview-dialog]')?.hasAttribute('open'),
        undefined,
        { timeout: 4000 },
      );
      assert.equal(
        await page.locator('#knockout-card').evaluate((el) => el.classList.contains('is-open')),
        true,
        'Closing PreviewModal via backdrop click must keep Knockout Card open underneath',
      );

      // Offline fallback + Retry recovery
      routeState.simulateOffline = true;
      await context.setOffline(true);
      await page.locator('#ko-preview:not([hidden])').click();
      await page.waitForSelector('[data-preview-fallback]:not([hidden])', { timeout: 5000 });
      assert.equal((await readPreviewMetrics(page)).iframeCount, 0);

      routeState.simulateOffline = false;
      await context.setOffline(false);
      await page.locator('[data-preview-retry]').click();
      await page.waitForSelector('[data-preview-dialog][open] iframe.preview-iframe.is-loaded', { timeout: 14000 });

      await closePreviewAndKnockout(page);
      const remainingKnocked = await page.locator('[data-work-row].is-knocked').count();
      assert.equal(remainingKnocked, 0, 'All knocked rows must return after clicking Back');

      // Quickies section check (corkboard pinboard, draggable infinite ribbons, shuffle & pause controls)
      await page.locator('#quickies').scrollIntoViewIfNeeded();
      await page.mouse.move(480, 320);
      await page.waitForFunction(
        (prev) => {
          const cur = document.getElementById('psychedelic-cursor')?.dataset.bodyColor || '';
          return Boolean(cur) && cur !== prev;
        },
        orbitMetrics.bodyColor,
        { timeout: 6000 },
      );
      const midScrollColor = await page.evaluate(() => document.getElementById('psychedelic-cursor')?.dataset.bodyColor || '');
      assert.notEqual(midScrollColor, orbitMetrics.bodyColor, 'Cursor colors must shift smoothly with scroll');
      assert.equal(await page.locator('#quickies [data-cv-highlight-idx]').count(), 14, 'Goodies must render all 14 highlights');
      assert.equal(await page.locator('#quickies [data-cv-lang-idx]').count(), 3, 'Goodies must render all 3 languages');
      assert.equal(await page.locator('#quickies [data-cv-exp-idx]').count(), 5, 'Goodies must render all 5 experience items');
      assert.equal(await page.locator('#quickies [data-cv-edu-idx]').count(), 5, 'Goodies must render all 5 education items');
      assert.equal(await page.locator('[data-pinboard] .pushpin').count(), 10, 'Pinboard must render 10 pushpins for Experience + Education notes');
      assert.equal(await page.locator('#quickies [data-print-cv]').count(), 0, 'Download PDF button must not appear inside Goodies header');
      const goodiesTag = await page.locator('#quickies [data-i18n="quickiesTag"]').textContent();
      assert.equal(goodiesTag?.trim(), '02 // GOODIES', 'Section tag must be renamed to "02 // GOODIES"');
      const eduTitleEnInit = await page.locator('#quickies [data-i18n="quickiesEducationTitle"]').textContent();
      assert.equal(eduTitleEnInit?.trim(), 'Education', 'Default language must be English ("Education")');
      const highlightOrder = await page.locator('#quickies [data-cv-highlight-idx] [data-cv-highlight-label]').allTextContents();
      assert.ok(
        highlightOrder.indexOf('AutoCAD') < highlightOrder.indexOf('Microsoft Project'),
        `Expected AutoCAD before Microsoft Project, got: ${highlightOrder.join(', ')}`,
      );
      const expSerials = await page.locator('#quickies [data-cv-exp-idx] .stub-serial').allTextContents();
      assert.deepEqual(expSerials.map((s) => s.trim()), ['EXP·05', 'EXP·04', 'EXP·03', 'EXP·02', 'EXP·01'], 'Experience serials must count down from newest (05) to oldest (01)');
      const eduSerials = await page.locator('#quickies [data-cv-edu-idx] .stub-serial').allTextContents();
      assert.deepEqual(eduSerials.map((s) => s.trim()), ['EDU·05', 'EDU·04', 'EDU·03', 'EDU·02', 'EDU·01'], 'Education serials must count down from newest (05) to oldest (01)');

      // Infinite ribbon coverage + manual pointer drag/scrub check
      const ribbonStats = await page.evaluate(() =>
        Array.from(document.querySelectorAll('[data-ribbon-band]')).map((band) => {
          const track = band.querySelector('[data-ribbon-track]');
          return {
            copies: Number(band.dataset.ribbonCopies || '0'),
            trackW: track ? track.getBoundingClientRect().width : 0,
            bandW: band.getBoundingClientRect().width,
            offset: Number(band.dataset.ribbonOffset || '0'),
          };
        }),
      );
      assert.equal(ribbonStats.length, 2, 'Expected 2 kinetic ribbon bands');
      for (const rs of ribbonStats) {
        assert.ok(rs.copies >= 4, `Expected >=4 ribbon group copies for gapless infinite scroll, got ${rs.copies}`);
        assert.ok(rs.trackW >= rs.bandW * 2, `Ribbon track width (${rs.trackW}) must cover >= 2x band width (${rs.bandW})`);
      }

      await page.locator('[data-ribbons-toggle]').click();
      assert.equal(
        await page.locator('.kinetic-ribbons').evaluate((el) => el.classList.contains('is-paused')),
        true,
        'Ribbons pause button must toggle .is-paused',
      );
      const firstBandBox = await page.locator('[data-ribbon-band]').first().boundingBox();
      assert.ok(firstBandBox, 'Expected first ribbon band boundingBox');
      const offsetBeforeDrag = await page.locator('[data-ribbon-band]').first().evaluate((el) => Number(el.dataset.ribbonOffset || '0'));
      await page.mouse.move(firstBandBox.x + 520, firstBandBox.y + firstBandBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(firstBandBox.x + 320, firstBandBox.y + firstBandBox.height / 2, { steps: 6 });
      await page.mouse.up();
      await page.waitForTimeout(80);
      const offsetAfterDrag = await page.locator('[data-ribbon-band]').first().evaluate((el) => Number(el.dataset.ribbonOffset || '0'));
      assert.notEqual(offsetAfterDrag, offsetBeforeDrag, 'Dragging a ribbon must scrub its offset even while paused');
      await page.locator('[data-ribbons-toggle]').click();

      const chaosEffects = await page.evaluate(() => {
        const btn = document.querySelector('[data-chaos-shuffle]');
        const firstNote = document.querySelector('#quickies [data-cv-exp-idx="0"]');
        if (!(btn instanceof HTMLElement)) return null;
        const rot0 = firstNote instanceof HTMLElement ? firstNote.style.getPropertyValue('--rot') : '';
        btn.click();
        const rot1 = firstNote instanceof HTMLElement ? firstNote.style.getPropertyValue('--rot') : '';
        btn.click();
        const rot2 = firstNote instanceof HTMLElement ? firstNote.style.getPropertyValue('--rot') : '';
        return {
          shuffled: document.getElementById('chaos-board')?.getAttribute('data-shuffled') || '0',
          hudQuake: document.documentElement.classList.contains('is-chaos-quake'),
          sectionShaken: document.getElementById('quickies')?.classList.contains('is-chaos-shaken'),
          boostedBands: document.querySelectorAll('[data-ribbon-band][data-ribbon-boost="1"]').length,
          clayQuake: document.getElementById('clay-canvas')?.dataset.quake || '0',
          rotChangedTwice: rot0 !== rot1 && rot1 !== rot2,
        };
      });
      assert.ok(chaosEffects, 'Expected [data-chaos-shuffle] button');
      assert.equal(chaosEffects.shuffled, '2', 'Chaos shuffle button must update board state on each click');
      assert.equal(chaosEffects.rotChangedTwice, true, 'Chaos shuffle must change card resting rotation on every click');
      assert.equal(chaosEffects.hudQuake, true, 'Chaos button must shake HUD header buttons via html.is-chaos-quake');
      assert.equal(chaosEffects.sectionShaken, true, 'Chaos button must quake Goodies section/pinboard');
      assert.equal(chaosEffects.boostedBands, 2, 'Chaos button must hyper-boost both kinetic ribbons');
      assert.equal(chaosEffects.clayQuake, '1', 'Chaos button must shake WebGL2 3D clay sculpture');
      await maybeShot(page, 'desktop-quickies');

      // Profile description must not end with a trailing period (ES)
      const aboutEs = (await page.locator('#quickies .chaos-about').textContent())?.trim() || '';
      assert.ok(aboutEs.length > 20 && !aboutEs.endsWith('.'), `Profile description (ES) must not end with a period: ${aboutEs}`);

      // Wait for chaos quake animation to settle before measuring pinboard geometry
      await page.waitForFunction(
        () => !document.getElementById('quickies')?.classList.contains('is-chaos-shaken'),
        undefined,
        { timeout: 3000 },
      );

      // Broken pinboard cutouts + content-fitted paper note heights (zero vertical dead space)
      const pinboardChecks = await page.evaluate(() => {
        const slab = document.querySelector('[data-pinboard-slab]');
        const slabStyle = slab ? getComputedStyle(slab) : null;
        const maskImg = slabStyle?.maskImage || slabStyle?.webkitMaskImage || '';
        const hasRim = Boolean(document.querySelector('.pinboard-damage-rim'));
        const wall = document.querySelector('.pin-wall');
        const wallAlign = wall ? getComputedStyle(wall).alignItems : '';
        const notes = Array.from(document.querySelectorAll('.pin-note')).map((note) => {
          const r = note.getBoundingClientRect();
          const title = note.querySelector('.stub-title')?.getBoundingClientRect();
          const inst = note.querySelector('.stub-inst')?.getBoundingClientRect();
          return {
            h: r.height,
            gap: title && inst ? inst.top - title.bottom : 0,
          };
        });
        const heights = notes.map((n) => n.h);
        const slabRect = slab?.getBoundingClientRect();
        const corkRect = document.querySelector('.pinboard-slab-cork')?.getBoundingClientRect();
        const rivetRect = document.querySelector('.board-rivet--tl')?.getBoundingClientRect();
        const rivetInWoodFrame = Boolean(
          slabRect &&
            corkRect &&
            rivetRect &&
            rivetRect.left + rivetRect.width * 0.5 > slabRect.left &&
            rivetRect.left + rivetRect.width * 0.5 < corkRect.left &&
            rivetRect.top + rivetRect.height * 0.5 > slabRect.top &&
            rivetRect.top + rivetRect.height * 0.5 < corkRect.top,
        );
        return {
          maskImg,
          hasRim,
          wallAlign,
          rivetInWoodFrame,
          maxGap: Math.max(...notes.map((n) => n.gap)),
          heightSpread: Math.max(...heights) - Math.min(...heights),
        };
      });
      assert.ok(
        pinboardChecks.maskImg.includes('pinboard-damage-mask'),
        `Expected broken pinboard mask-image, got: ${pinboardChecks.maskImg}`,
      );
      assert.equal(pinboardChecks.hasRim, true, 'Expected torn cork rim SVG overlay inside pinboard');
      assert.equal(pinboardChecks.rivetInWoodFrame, true, 'Corner screw must be centered inside the wooden frame, not the cork');
      assert.notEqual(pinboardChecks.wallAlign, 'stretch', `Expected .pin-wall align-items not to stretch, got ${pinboardChecks.wallAlign}`);
      assert.ok(pinboardChecks.maxGap <= 22, `Expected tight subtitle spacing inside pin notes (<=22px), got ${pinboardChecks.maxGap.toFixed(1)}px`);
      assert.ok(pinboardChecks.heightSpread >= 10, `Expected pin notes to adapt height to content (spread >=10px), got ${pinboardChecks.heightSpread.toFixed(1)}px`);

      // Capture full pinboard view and verify cursor does NOT dodge cards
      await page.locator('[data-pinboard]').scrollIntoViewIfNeeded();
      await page.waitForTimeout(320);
      const firstCardBox = await page.locator('[data-pinboard] [data-cv-exp-idx="0"]').boundingBox();
      if (firstCardBox) {
        await page.mouse.move(firstCardBox.x + firstCardBox.width / 2, firstCardBox.y + firstCardBox.height / 2, { steps: 4 });
        await page.waitForTimeout(160);
        const cardDodging = await page.evaluate(() => document.getElementById('psychedelic-cursor')?.dataset.dodging || '0');
        assert.equal(cardDodging, '0', 'Psychedelic eye must NOT dodge pinned cards');
      }
      await maybeShot(page, 'desktop-pinboard');

      // Quiet Contact fade-to-black + smooth --quiet-progress brand cross-fade check
      await page.locator('#contact').scrollIntoViewIfNeeded();
      await page.waitForFunction(
        () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--quiet-progress') || '0') > 0.85,
        undefined,
        { timeout: 6000 },
      );
      const quietMetrics = await page.evaluate(() => ({
        isQuiet: document.body.classList.contains('is-quiet'),
        quietProgress: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--quiet-progress') || '0'),
        hasObsidianLayer: Boolean(document.querySelector('.hud-brand-obsidian')),
      }));
      assert.equal(quietMetrics.isQuiet, true, 'Scrolling to #contact must trigger quiet dark mode (body.is-quiet)');
      assert.ok(quietMetrics.quietProgress > 0.85, `Expected --quiet-progress > 0.85 at #contact, got ${quietMetrics.quietProgress}`);
      assert.equal(quietMetrics.hasObsidianLayer, true, 'Expected continuous obsidian cross-fade layer in .hud-brand');
      const footerSig = (await page.locator('.quiet-sig').textContent())?.trim() || '';
      assert.equal(footerSig, 'ARIEL BUSTILLO LEÓN', `Footer signature must not include year, got: ${footerSig}`);
      assert.equal(/\d{4}/.test(footerSig), false, 'Footer signature must not contain a 4-digit year');

      // Contact statement copy + editorial inline contact form (required subject + /api/contact + mailto fallback)
      const contactStatementEnInit = (await page.locator('.quiet-statement').textContent())?.replace(/\s+/g, ' ').trim() || '';
      assert.ok(
        contactStatementEnInit.includes('Less noise, more product'),
        `Expected default EN contact statement, got: ${contactStatementEnInit}`,
      );
      const contactLayoutDesktop = await page.evaluate(() => {
        const form = document.getElementById('contact-form');
        const r = form?.getBoundingClientRect();
        return {
          hasForm: Boolean(form),
          overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          inViewportX: r ? r.left >= 0 && r.right <= window.innerWidth + 1 : false,
        };
      });
      assert.equal(contactLayoutDesktop.hasForm, true, 'Expected #contact-form in #contact');
      assert.equal(contactLayoutDesktop.overflowX, false, 'Desktop #contact must have zero horizontal overflow');
      assert.equal(contactLayoutDesktop.inViewportX, true, 'Desktop #contact-form must stay within viewport');
      await maybeShot(page, 'desktop-contact-quiet');

      // 1) Missing required subject must block submit and flag aria-invalid="true"
      let contactCalls = 0;
      let capturedPayload = null;
      let contactFailNext = false;
      await page.route('**/api/contact', async (route) => {
        contactCalls += 1;
        capturedPayload = route.request().postDataJSON();
        if (contactFailNext) {
          return route.fulfill({
            status: 503,
            contentType: 'application/json',
            body: JSON.stringify({ ok: false, error: 'not_configured' }),
          });
        }
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ok: true }),
        });
      });

      await page.fill('#contact-email', 'hello@example.com');
      await page.fill('#contact-message', 'Hola Ariel, quiero proponerte un proyecto web.');
      await page.locator('[data-contact-submit]').click();
      assert.equal(contactCalls, 0, 'Submitting without required subject must NOT call /api/contact');
      assert.equal(
        await page.locator('#contact-subject').getAttribute('aria-invalid'),
        'true',
        'Empty required subject must be flagged aria-invalid="true"',
      );

      // 2) Complete form with subject -> sends JSON to /api/contact and resets cleanly
      await page.fill('#contact-subject', 'Propuesta de producto');
      await page.locator('[data-contact-submit]').click();
      await page.waitForFunction(
        () => document.querySelector('[data-contact-status]')?.getAttribute('data-state') === 'success',
        undefined,
        { timeout: 4000 },
      );
      assert.equal(contactCalls, 1, 'Valid form submission must POST to /api/contact');
      assert.equal(capturedPayload?.email, 'hello@example.com');
      assert.equal(capturedPayload?.subject, 'Propuesta de producto');
      assert.equal(capturedPayload?.message, 'Hola Ariel, quiero proponerte un proyecto web.');
      assert.equal(await page.locator('#contact-subject').inputValue(), '', 'Form must reset after successful send');

      // 3) Upstream 503 error -> shows error status and pre-filled mailto fallback
      contactFailNext = true;
      await page.fill('#contact-email', 'dev@example.com');
      await page.fill('#contact-subject', 'Consulta rápida');
      await page.fill('#contact-message', 'Probando fallback de correo en caso de fallo.');
      await page.locator('[data-contact-submit]').click();
      await page.waitForFunction(
        () => document.querySelector('[data-contact-status]')?.getAttribute('data-state') === 'error',
        undefined,
        { timeout: 4000 },
      );
      const fallbackHref = await page.locator('[data-contact-mailto]:not([hidden])').getAttribute('href');
      assert.ok(
        fallbackHref?.startsWith('mailto:') && fallbackHref.includes('Consulta'),
        `Expected pre-filled mailto fallback link, got: ${fallbackHref}`,
      );
      await page.unroute('**/api/contact');

      // EN -> ES switch check + single-line Quickies header in Spanish
      await page.locator('[data-lang-toggle]').click();
      await page.waitForTimeout(180);
      const contactStatementEs = (await page.locator('.quiet-statement').textContent())?.replace(/\s+/g, ' ').trim() || '';
      assert.ok(
        contactStatementEs.includes('Menos ruido, más producto'),
        `Expected updated ES contact statement, got: ${contactStatementEs}`,
      );
      const quickiesEsMetrics = await page.evaluate(() => {
        const heading = document.getElementById('quickies-heading')?.getBoundingClientRect();
        const actions = document.querySelector('.quickies-head-actions')?.getBoundingClientRect();
        return {
          headingText: document.getElementById('quickies-heading')?.textContent?.trim() || '',
          eduTitle: document.querySelector('#quickies [data-i18n="quickiesEducationTitle"]')?.textContent?.trim() || '',
          sameRow: Boolean(heading && actions && actions.top < heading.bottom && heading.right <= actions.left + 2),
        };
      });
      assert.equal(quickiesEsMetrics.headingText, 'Sobre mí, sin rodeos.');
      assert.equal(quickiesEsMetrics.eduTitle, 'Educación', 'Education section title in ES must be "Educación"');
      assert.equal(quickiesEsMetrics.sameRow, true, 'Spanish Quickies heading and actions must stay on a single row on desktop');

      // CV Dialog check (full dossier: highlights + languages + exp + edu + alien top-layer + user-select)
      await page.locator('[data-open-cv-dialog]').first().click();
      await page.waitForSelector('#cv-dialog[open]', { timeout: 3000 });
      const topLayerAndSelect = await page.evaluate(() => {
        const cursor = document.getElementById('psychedelic-cursor');
        const emailInput = document.querySelector('#contact input[type="email"]');
        return {
          cursorPopoverOpen: Boolean(cursor && cursor.matches(':popover-open')),
          cursorDisplay: cursor ? getComputedStyle(cursor).display : '',
          bodyUserSelect: getComputedStyle(document.body).userSelect || getComputedStyle(document.body).webkitUserSelect,
          inputUserSelect: emailInput ? (getComputedStyle(emailInput).userSelect || getComputedStyle(emailInput).webkitUserSelect) : '',
        };
      });
      assert.equal(topLayerAndSelect.cursorPopoverOpen, true, 'Psychedelic cursor must remain in top-layer (:popover-open) above CV Dialog');
      assert.equal(topLayerAndSelect.cursorDisplay, 'block', 'Psychedelic cursor must stay visible above CV Dialog');
      assert.equal(topLayerAndSelect.bodyUserSelect, 'none', 'Studio text must be non-selectable (user-select: none)');
      assert.equal(topLayerAndSelect.inputUserSelect, 'text', 'Contact inputs must remain selectable');
      assert.equal(await page.locator('#cv-dialog [data-cv-highlight-idx]').count(), 14, 'CV Dialog must render all 14 highlights');
      assert.equal(await page.locator('#cv-dialog [data-cv-lang-idx]').count(), 3, 'CV Dialog must render all 3 languages');
      await page.locator('[data-close-cv-dialog]').click();
      await page.waitForTimeout(220);

      assert.equal(pageErrors.length, 0, `Unexpected desktop pageerrors: ${pageErrors.join(' | ')}`);
      await context.close();
      console.log('[verify-previews] PASS Desktop (1440x900) — Knockout, Preview 1:1, Quickies, Quiet Contact, ES/EN, CV Dialog');
    }

    // 2. ADAPTIVE FIT (1510x860 -> DR8P scaling)
    if (embeddableEntries.some((e) => e.slug === 'dr8p')) {
      const context = await browser.newContext({ viewport: { width: 1510, height: 860 } });
      await setupDeterministicRoutes(context, embeddableEntries);
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(`${err.message} (${page.url()})`));

      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await openProjectPreview(page, /dr8p/i);

      const m = await readPreviewMetrics(page);
      assert.notEqual(m.iframeTransform, 'none', 'DR8P must adaptively scale when stageHeight < 900');
      assert.equal(m.iframeLayoutH, 900);
      assert.ok(Math.abs(m.iframeRect.h - m.stageRect.h) <= 1.5);

      await closePreviewAndKnockout(page);
      assert.equal(pageErrors.length, 0, `Unexpected adaptive fit pageerrors: ${pageErrors.join(' | ')}`);
      await context.close();
      console.log('[verify-previews] PASS Adaptive Fit (1510x860 DR8P)');
    }

    // 3. MOBILE (390x844): Edge-to-edge native 1:1 sheet + responsive layout
    {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await setupDeterministicRoutes(context, embeddableEntries);
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(`${err.message} (${page.url()})`));

      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      const mobHud = await page.evaluate(() => {
        const brand = document.querySelector('.hud-brand')?.getBoundingClientRect();
        const lang = document.querySelector('[data-lang-toggle]')?.getBoundingClientRect();
        const cv = document.querySelector('.hud-cv-btn')?.getBoundingClientRect();
        return {
          overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          brand,
          lang,
          cv,
          vw: window.innerWidth,
        };
      });
      assert.equal(mobHud.overflowX, false, 'Mobile 390px must have zero horizontal overflow');
      assert.ok(mobHud.brand && mobHud.lang && mobHud.cv, 'Expected all mobile HUD buttons');
      assert.ok(mobHud.brand.right < mobHud.lang.left, 'Mobile brand and ES/EN must not overlap');
      assert.ok(mobHud.lang.right < mobHud.cv.left, 'Mobile ES/EN and CV must not overlap');
      assert.ok(mobHud.cv.right <= mobHud.vw, 'Mobile CV button must stay inside viewport');
      await maybeShot(page, 'mobile-hero');
      await page.locator('[data-pinboard]').scrollIntoViewIfNeeded();
      await page.waitForTimeout(260);
      await maybeShot(page, 'mobile-pinboard');

      await page.locator('#contact').scrollIntoViewIfNeeded();
      await page.waitForFunction(
        () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--quiet-progress') || '0') > 0.85,
        undefined,
        { timeout: 6000 },
      );
      const mobContact = await page.evaluate(() => {
        const form = document.getElementById('contact-form');
        const r = form?.getBoundingClientRect();
        return {
          overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          inViewportX: r ? r.left >= 0 && r.right <= window.innerWidth + 1 : false,
        };
      });
      assert.equal(mobContact.overflowX, false, 'Mobile 390px #contact must have zero horizontal overflow');
      assert.equal(mobContact.inViewportX, true, 'Mobile 390px #contact-form must stay inside viewport');
      await maybeShot(page, 'mobile-contact-quiet');

      const firstEmbedSlug = embeddableEntries.find((e) => e.slug !== 'dr8p')?.slug || embeddableEntries[0].slug;
      await openProjectPreview(page, new RegExp(firstEmbedSlug, 'i'));
      const m = await readPreviewMetrics(page);
      assert.equal(m.iframeTransform, 'none', 'Mobile 390x844 preview must render 1:1');
      assert.equal(m.switcherVisible, false, 'Desktop/Mobile switcher must be hidden on mobile');
      assert.ok(m.iframeRect.w >= 355, `Mobile iframe width (${m.iframeRect.w}) must fill sheet`);
      await closePreviewAndKnockout(page);

      assert.equal(pageErrors.length, 0, `Unexpected mobile pageerrors: ${pageErrors.join(' | ')}`);
      await context.close();
      console.log('[verify-previews] PASS Mobile (390x844) — responsive + 1:1 preview sheet');
    }

    // 4. NO-WEBGL2 FALLBACK (CI headless / GPU-less guard)
    {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await setupDeterministicRoutes(context, embeddableEntries);
      await context.addInitScript(() => {
        const orig = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
          if (type === 'webgl2' || type === 'webgl') return null;
          return orig.call(this, type, ...rest);
        };
      });
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(`${err.message} (${page.url()})`));

      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      await page.locator('#contact').scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      const isQuiet = await page.evaluate(() => document.body.classList.contains('is-quiet'));
      assert.equal(isQuiet, true, 'Quiet mode (body.is-quiet) must activate even when WebGL2 is unavailable');
      assert.equal(pageErrors.length, 0, `Unexpected no-WebGL2 pageerrors: ${pageErrors.join(' | ')}`);
      await context.close();
      console.log('[verify-previews] PASS No-WebGL2 Fallback — scroll & quiet mode work without GPU');
    }

    console.log('\nPASS: All Studio Portfolio & interactive preview E2E assertions passed!');
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => {
  const msg = err?.stack || err?.message || String(err);
  if (process.env.GITHUB_ACTIONS === 'true') {
    process.stdout.write(`::error title=verify-previews::${sanitizeAnnotation(msg)}\n`);
  }
  console.error('[verify-previews] FAIL:', err);
  process.exit(1);
});
