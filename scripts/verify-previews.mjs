#!/usr/bin/env node
/**
 * Suite E2E Playwright para verificar el sistema de Previews Interactivas 1:1:
 *  - Verifica dist/preview-manifest.json y consistencia con botones visibles
 *  - Valida Desktop (1440x900), Laptop (1280x720) y Mobile (390x844)
 *  - Aserta renderizado 1:1 estricto (transform === 'none', apertura maximizada, resolución Desktop)
 *  - Prueba conmutador Desktop/Mobile 390px, Reload, Close/Escape
 *  - Prueba handoff desde CommandPalette (⌘K), i18n ES/EN y fallback offline + Retry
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
      body {
        margin: 0;
        min-height: 150vh;
        font-family: system-ui, -apple-system, sans-serif;
        background: #0b1224;
        color: #f8fafc;
        padding: 24px;
      }
      .card {
        max-width: 720px;
        margin: 0 auto;
        padding: 20px;
        border-radius: 14px;
        border: 1px solid rgba(148, 163, 184, 0.25);
        background: #111a33;
      }
      button {
        margin-top: 12px;
        padding: 8px 14px;
        border-radius: 8px;
        border: 0;
        background: #22d3ee;
        color: #030712;
        font-weight: 700;
        cursor: pointer;
      }
    </style>
  </head>
  <body>
    <main class="card">
      <h1>${slug}</h1>
      <p>${targetUrl}</p>
      <button type="button" onclick="this.textContent='Clicked!'">Interact</button>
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
    // Keep external API/background calls deterministic without touching live network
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
      hasStatusDot: Boolean(dlg?.querySelector('[data-preview-status-dot]')),
      hasLivePill: Boolean(dlg?.querySelector('[data-preview-live-pill]')),
      hasExpandBtn: Boolean(dlg?.querySelector('[data-preview-expand]')),
      desktopResText: dlg?.querySelector('[data-preview-desktop-res]')?.textContent?.trim() || '',
      loaderHidden: Boolean(loader?.hidden),
      fallbackHidden: Boolean(fallback?.hidden),
      switcherVisible: switcher ? getComputedStyle(switcher).display !== 'none' : false,
      iframeCount: dlg ? dlg.querySelectorAll('iframe').length : 0,
      iframeLoadedClass: Boolean(iframe?.classList.contains('is-loaded')),
      iframeLoadingAttr: iframe?.getAttribute('loading') || iframe?.loading || null,
      iframeTransform: iframe ? getComputedStyle(iframe).transform : null,
      iframeLayoutW: iframe ? iframe.offsetWidth : 0,
      iframeLayoutH: iframe ? iframe.offsetHeight : 0,
      dlgRect: rect(dlg),
      wrapRect: rect(wrap),
      stageRect: rect(stage),
      iframeRect: rect(iframe),
    };
  });
}

async function main() {
  const manifestPath = path.join(distDir, 'preview-manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'dist/preview-manifest.json must exist');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.ok(manifest && typeof manifest.entries === 'object', 'preview-manifest.json must contain entries');

  const embeddableEntries = Object.values(manifest.entries).filter((e) => e.mode === 'iframe');
  const embeddableSlugs = embeddableEntries.map((e) => e.slug);
  assert.ok(embeddableSlugs.length > 0, 'Expected at least 1 embeddable preview entry in manifest');
  console.log(
    `[verify-previews] Manifest loaded (${LIVE_NETWORK ? 'LIVE_NETWORK' : 'DETERMINISTIC_FIXTURE'}): ${embeddableSlugs.length} embeddable (${embeddableSlugs.join(', ')})`,
  );

  const { server, port } = await startDistServer();
  const baseUrl = `http://127.0.0.1:${port}/portfolio/`;
  let browser = null;

  try {
    browser = await launchBrowser();

    // =========================================================================
    // 1. DESKTOP (1440x900): Full lifecycle, 1:1 maximized geometry, Mobile 390px, Reload, ⌘K, i18n, Offline fallback
    // =========================================================================
    {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const routeState = await setupDeterministicRoutes(context, embeddableEntries);
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(`${err.message} (${page.url()})`));

      await page.goto(baseUrl, { waitUntil: 'networkidle' });

      // WCAG 2.5.3 guard on ES / EN toggle
      const langAria = await page.locator('[data-lang-toggle]').getAttribute('aria-label');
      assert.ok(langAria && langAria.includes('ES / EN'), `Expected lang toggle aria-label to include "ES / EN", got: ${langAria}`);

      const visibleBtns = await page.locator('[data-preview-btn]:not([hidden])').all();
      assert.equal(
        visibleBtns.length,
        embeddableSlugs.length,
        `Visible preview buttons (${visibleBtns.length}) must match embeddable manifest entries (${embeddableSlugs.length})`,
      );

      for (let i = 0; i < visibleBtns.length; i++) {
        const btn = visibleBtns[i];
        const name = await btn.getAttribute('data-preview-name');
        const minHeightAttr = Number((await btn.getAttribute('data-preview-min-height')) || '');
        const hasMinHeight = Number.isFinite(minHeightAttr) && minHeightAttr > 0;
        await btn.click();

        await page.waitForSelector('[data-preview-dialog][open] iframe.preview-iframe.is-loaded', { timeout: 14000 });
        await page.waitForTimeout(300);

        const m = await readPreviewMetrics(page);
        assert.equal(m.dialogOpen, true, `[${name}] dialog must be open`);
        assert.equal(m.isPreviewOpenClass, true, `[${name}] html.is-preview-open must be set`);
        assert.equal(m.hasStatusDot, false, `[${name}] status dot must be removed`);
        assert.equal(m.hasLivePill, false, `[${name}] live pill must be removed`);
        assert.equal(m.hasExpandBtn, false, `[${name}] expand button must be removed`);
        assert.equal(m.iframeLoadedClass, true, `[${name}] iframe must be marked is-loaded`);
        assert.equal(m.loaderHidden, true, `[${name}] loader must hide after load`);
        assert.equal(m.fallbackHidden, true, `[${name}] fallback must remain hidden`);
        assert.equal(m.iframeLoadingAttr, 'eager', `[${name}] iframe must load eagerly on demand`);
        if (hasMinHeight && m.stageRect.h < minHeightAttr) {
          assert.notEqual(
            m.iframeTransform,
            'none',
            `[${name}] adaptive fit must scale when stageHeight (${m.stageRect.h}) < minHeight (${minHeightAttr})`,
          );
          assert.equal(
            m.iframeLayoutH,
            minHeightAttr,
            `[${name}] virtual iframe height (${m.iframeLayoutH}) must equal minHeight (${minHeightAttr})`,
          );
          assert.ok(
            Math.abs(m.iframeRect.h - m.stageRect.h) <= 1.5,
            `[${name}] scaled iframe height (${m.iframeRect.h}) must fill stage height (${m.stageRect.h})`,
          );
        } else {
          assert.equal(m.iframeTransform, 'none', `[${name}] iframe must render 1:1 with transform: none`);
        }
        assert.ok(m.dlgRect.w >= 1400, `[${name}] Desktop 1440 dialog width (${m.dlgRect.w}) must open maximized (>= 1400px)`);
        assert.ok(m.dlgRect.h >= 870, `[${name}] Desktop 1440 dialog height (${m.dlgRect.h}) must open maximized (>= 870px)`);
        assert.ok(m.iframeRect.w >= 1400, `[${name}] Desktop 1440 iframe width (${m.iframeRect.w}) must be >= 1400px`);
        assert.ok(m.iframeRect.h >= 815, `[${name}] Desktop 1440 iframe height (${m.iframeRect.h}) must be >= 815px`);
        assert.match(m.desktopResText, /^\d+×\d+$/, `[${name}] Desktop resolution badge must match W×H, got "${m.desktopResText}"`);
        const [resW, resH] = m.desktopResText.split('×').map(Number);
        assert.ok(
          Math.abs(resW - Math.round(m.iframeRect.w)) <= 2 && Math.abs(resH - Math.round(m.iframeRect.h)) <= 2,
          `[${name}] Desktop resolution badge (${m.desktopResText}) must match iframe viewport (${Math.round(m.iframeRect.w)}×${Math.round(m.iframeRect.h)})`,
        );
        assert.ok(
          Math.abs(m.iframeRect.w - m.stageRect.w) <= 1.5,
          `[${name}] iframe width (${m.iframeRect.w}) must match stage width (${m.stageRect.w}) without border clipping`,
        );

        if (i < 2) {
          await maybeShot(page, `after-desktop-${name}-desktop`);
        }

        if (i === 0) {
          // Test Desktop -> Mobile 390px mode
          await page.locator('[data-preview-mode="mobile"]').click();
          await page.waitForTimeout(350);
          const mMob = await readPreviewMetrics(page);
          assert.equal(mMob.mode, 'mobile');
          assert.equal(mMob.iframeTransform, 'none', 'Mobile 390px device frame must also be 1:1 (transform: none)');
          assert.ok(
            Math.abs(mMob.iframeRect.w - 390) <= 2,
            `Mobile device frame iframe width should be ~390px, got ${mMob.iframeRect.w}`,
          );
          await maybeShot(page, `after-desktop-${name}-mobile390`);

          // Return to Desktop mode
          await page.locator('[data-preview-mode="desktop"]').click();
          await page.waitForTimeout(300);

          // Test Reload button
          await page.locator('[data-preview-reload]').click();
          await page.waitForSelector('[data-preview-dialog][open] iframe.preview-iframe.is-loaded', { timeout: 14000 });
          const reloadedM = await readPreviewMetrics(page);
          assert.equal(reloadedM.iframeLoadedClass, true, 'Reload must mark iframe as loaded');
          assert.equal(reloadedM.loaderHidden, true, 'Reload must hide loader');
          assert.equal(reloadedM.fallbackHidden, true, 'Reload must keep fallback hidden');
        }

        await page.locator('[data-preview-close]').click();
        await page.waitForTimeout(320);
        const closed = await readPreviewMetrics(page);
        assert.equal(closed.dialogOpen, false, `[${name}] dialog must close`);
        assert.equal(closed.isPreviewOpenClass, false, `[${name}] html.is-preview-open must clear on close`);
        assert.equal(closed.iframeCount, 0, `[${name}] iframe must be destroyed on close`);
      }

      // Test CommandPalette (⌘K) -> Preview handoff (zero dual-dialog collision)
      const firstName = await visibleBtns[0].getAttribute('data-preview-name');
      await page.locator('[data-open-palette]').click();
      await page.waitForSelector('[data-palette-dialog][open]', { timeout: 3000 });
      await page.locator('[data-palette-input]').fill(`preview ${firstName}`);
      await page.waitForTimeout(150);
      await page.keyboard.press('Enter');
      await page.waitForSelector('[data-preview-dialog][open] iframe.preview-iframe.is-loaded', { timeout: 14000 });
      const paletteStillOpen = await page.evaluate(() => Boolean(document.querySelector('[data-palette-dialog]')?.open));
      assert.equal(paletteStillOpen, false, 'CommandPalette must be closed before PreviewModal opens');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(320);
      assert.equal((await readPreviewMetrics(page)).dialogOpen, false, 'Escape must close PreviewModal');

      // Test i18n switch (ES -> EN)
      await page.locator('[data-lang-toggle]').click();
      await page.waitForTimeout(150);
      const langAriaEn = await page.locator('[data-lang-toggle]').getAttribute('aria-label');
      assert.ok(langAriaEn && langAriaEn.includes('ES / EN'), `EN lang aria-label must keep "ES / EN", got: ${langAriaEn}`);
      await visibleBtns[0].click();
      await page.waitForSelector('[data-preview-dialog][open]', { timeout: 3000 });
      const openTabTextEn = await page.locator('[data-preview-external] [data-i18n="previewOpenTab"]').textContent();
      assert.equal(openTabTextEn?.trim(), 'Open in new tab');
      await page.locator('[data-preview-close]').click();
      await page.waitForTimeout(300);

      // Test Resilient Offline Fallback + Retry recovery
      routeState.simulateOffline = true;
      await context.setOffline(true);
      await visibleBtns[0].click();
      await page.waitForSelector('[data-preview-fallback]:not([hidden])', { timeout: 5000 });
      await page.waitForTimeout(320);
      const fbM = await readPreviewMetrics(page);
      assert.equal(fbM.fallbackHidden, false, 'Fallback overlay must be visible when offline');
      assert.equal(fbM.loaderHidden, true, 'Loader must be hidden when offline fallback shows');
      assert.equal(fbM.iframeCount, 0, 'Offline open must destroy iframe node');
      await maybeShot(page, 'after-desktop-offline-fallback');

      routeState.simulateOffline = false;
      await context.setOffline(false);
      await page.locator('[data-preview-retry]').click();
      await page.waitForSelector('[data-preview-dialog][open] iframe.preview-iframe.is-loaded', { timeout: 14000 });
      const retryM = await readPreviewMetrics(page);
      assert.equal(retryM.iframeLoadedClass, true, 'Retry after reconnecting must load live preview');
      assert.equal(retryM.loaderHidden, true, 'Retry must hide loader after loading');
      assert.equal(retryM.fallbackHidden, true, 'Retry must hide fallback after loading');
      await page.locator('[data-preview-close]').click();

      assert.equal(pageErrors.length, 0, `Unexpected desktop pageerrors: ${pageErrors.join(' | ')}`);
      await context.close();
      console.log('[verify-previews] PASS Desktop (1440x900) — all embeds, maximized 1:1, 390px device frame, Reload, ⌘K, i18n, Offline+Retry');
    }

    // =========================================================================
    // 2. ADAPTIVE FIT (1510x860 -> ~1494x790 stage) + ResizeObserver threshold
    // =========================================================================
    {
      const context = await browser.newContext({ viewport: { width: 1510, height: 860 } });
      await setupDeterministicRoutes(context, embeddableEntries);
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(`${err.message} (${page.url()})`));

      await page.goto(baseUrl, { waitUntil: 'networkidle' });

      // Standard 1:1 project at 1510x860 must remain transform: none
      const stdBtn = page.locator('[data-preview-btn]:not([hidden]):not([data-preview-min-height])').first();
      const stdName = await stdBtn.getAttribute('data-preview-name');
      await stdBtn.click();
      await page.waitForSelector('[data-preview-dialog][open] iframe.preview-iframe.is-loaded', { timeout: 14000 });
      await page.waitForTimeout(250);
      const stdM = await readPreviewMetrics(page);
      assert.equal(stdM.iframeTransform, 'none', `[1510x860 ${stdName}] standard preview must remain 1:1 (transform: none)`);
      await page.locator('[data-preview-close]').click();
      await page.waitForTimeout(280);

      // DR8P at 1510x860 (stage ~1494x790 < 900) must adaptively scale edge-to-edge
      const dr8pBtn = page.locator('[data-preview-btn][data-preview-min-height]:not([hidden])').first();
      const dr8pName = await dr8pBtn.getAttribute('data-preview-name');
      const dr8pMinH = Number(await dr8pBtn.getAttribute('data-preview-min-height'));
      await dr8pBtn.click();
      await page.waitForSelector('[data-preview-dialog][open] iframe.preview-iframe.is-loaded', { timeout: 14000 });
      await page.waitForTimeout(300);

      const m1510 = await readPreviewMetrics(page);
      assert.ok(m1510.stageRect.h < dr8pMinH, `[${dr8pName}] expected stageHeight (${m1510.stageRect.h}) < minHeight (${dr8pMinH})`);
      assert.notEqual(m1510.iframeTransform, 'none', `[${dr8pName}] must scale at 1510x860`);
      assert.equal(m1510.iframeLayoutH, dr8pMinH, `[${dr8pName}] virtual height must equal ${dr8pMinH}`);
      assert.ok(Math.abs(m1510.iframeRect.w - m1510.stageRect.w) <= 1.5, `[${dr8pName}] scaled width must match stage width`);
      assert.ok(Math.abs(m1510.iframeRect.h - m1510.stageRect.h) <= 1.5, `[${dr8pName}] scaled height must match stage height`);

      // Mobile 390px mode on DR8P must revert to strict 1:1 (transform: none)
      await page.locator('[data-preview-mode="mobile"]').click();
      await page.waitForTimeout(320);
      const mMob = await readPreviewMetrics(page);
      assert.equal(mMob.iframeTransform, 'none', `[${dr8pName}] Mobile 390px must stay 1:1 (transform: none)`);
      await page.locator('[data-preview-mode="desktop"]').click();
      await page.waitForTimeout(320);

      // ResizeObserver: tall viewport (stageHeight >= minHeight) -> strict 1:1 (transform: none)
      await page.setViewportSize({ width: 1440, height: 1100 });
      await page.waitForTimeout(250);
      const mTall = await readPreviewMetrics(page);
      assert.ok(mTall.stageRect.h >= dr8pMinH, `[${dr8pName}] expected tall stageHeight (${mTall.stageRect.h}) >= ${dr8pMinH}`);
      assert.equal(mTall.iframeTransform, 'none', `[${dr8pName}] must revert to 1:1 when stageHeight >= minHeight`);

      // ResizeObserver: shrink back to 1280x720 -> re-applies adaptive fit
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.waitForTimeout(250);
      const mShrink = await readPreviewMetrics(page);
      assert.notEqual(mShrink.iframeTransform, 'none', `[${dr8pName}] must re-apply scale when resized to 1280x720`);
      assert.equal(mShrink.iframeLayoutH, dr8pMinH);
      assert.ok(Math.abs(mShrink.iframeRect.w - mShrink.stageRect.w) <= 1.5);
      assert.ok(Math.abs(mShrink.iframeRect.h - mShrink.stageRect.h) <= 1.5);

      await page.locator('[data-preview-close]').click();
      await page.waitForTimeout(300);
      assert.equal(pageErrors.length, 0, `Unexpected 1510x860 pageerrors: ${pageErrors.join(' | ')}`);
      await context.close();
      console.log('[verify-previews] PASS Adaptive Fit (1510x860 -> 1494x790, 1440x1100 1:1 threshold, 1280x720 resize)');
    }

    // =========================================================================
    // 3. LAPTOP (1280x720): Standard 1:1 full-width + DR8P adaptive fit
    // =========================================================================
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
      await setupDeterministicRoutes(context, embeddableEntries);
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(`${err.message} (${page.url()})`));

      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      const stdBtn = page.locator('[data-preview-btn]:not([hidden]):not([data-preview-min-height])').first();
      const name = await stdBtn.getAttribute('data-preview-name');
      await stdBtn.click();
      await page.waitForSelector('[data-preview-dialog][open] iframe.preview-iframe.is-loaded', { timeout: 14000 });
      await page.waitForTimeout(300);

      const m = await readPreviewMetrics(page);
      assert.equal(m.iframeTransform, 'none', 'Laptop 1280x720 standard preview must render 1:1 with transform: none');
      assert.ok(m.iframeRect.w >= 1240, `Laptop 1280x720 iframe width (${m.iframeRect.w}) must fill maximized modal (>= 1240px)`);
      assert.ok(m.iframeRect.h >= 635, `Laptop 1280x720 iframe height (${m.iframeRect.h}) must maximize vertical space (>= 635px)`);
      await maybeShot(page, `after-laptop1280-${name}`);

      await page.locator('[data-preview-close]').click();
      await page.waitForTimeout(300);
      assert.equal(pageErrors.length, 0, `Unexpected laptop pageerrors: ${pageErrors.join(' | ')}`);
      await context.close();
      console.log('[verify-previews] PASS Laptop (1280x720) — crisp 1:1 full-width stage');
    }

    // =========================================================================
    // 3. MOBILE (390x844): Edge-to-edge native 1:1 sheet
    // =========================================================================
    {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await setupDeterministicRoutes(context, embeddableEntries);
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(`${err.message} (${page.url()})`));

      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      const btns = await page.locator('[data-preview-btn]:not([hidden])').all();
      for (let i = 0; i < Math.min(2, btns.length); i++) {
        const name = await btns[i].getAttribute('data-preview-name');
        await btns[i].click();
        await page.waitForSelector('[data-preview-dialog][open] iframe.preview-iframe.is-loaded', { timeout: 14000 });
        await page.waitForTimeout(300);

        const m = await readPreviewMetrics(page);
        assert.equal(m.iframeTransform, 'none', `[Mobile ${name}] must render 1:1 with transform: none`);
        assert.equal(m.switcherVisible, false, `[Mobile ${name}] Desktop/Mobile switcher must stay hidden on real phones`);
        assert.ok(m.iframeRect.w >= 355, `[Mobile ${name}] iframe width (${m.iframeRect.w}) must fill mobile sheet edge-to-edge`);
        await maybeShot(page, `after-mobile390-${name}`);

        await page.locator('[data-preview-close]').click();
        await page.waitForTimeout(300);
        assert.equal((await readPreviewMetrics(page)).iframeCount, 0, `[Mobile ${name}] iframe must be destroyed on close`);
      }

      assert.equal(pageErrors.length, 0, `Unexpected mobile pageerrors: ${pageErrors.join(' | ')}`);
      await context.close();
      console.log('[verify-previews] PASS Mobile (390x844) — edge-to-edge native 1:1 sheet');
    }

    console.log('\nPASS: All interactive preview E2E assertions passed across Desktop, Laptop, and Mobile!');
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
