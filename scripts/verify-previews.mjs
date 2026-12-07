#!/usr/bin/env node
/**
 * Suite E2E Playwright para verificar el sistema de Previews Interactivas 1:1:
 *  - Verifica dist/preview-manifest.json y consistencia con botones visibles
 *  - Valida Desktop (1440x900), Laptop (1280x720) y Mobile (390x844)
 *  - Aserta renderizado 1:1 estricto (transform === 'none', cero recorte subpíxel)
 *  - Prueba conmutador Desktop/Mobile 390px, Expand, Reload, Close/Escape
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
    const statusDot = dlg?.querySelector('[data-preview-status-dot]');
    const switcher = dlg?.querySelector('[role="group"][aria-label="Viewport"]');
    const rect = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { w: r.width, h: r.height, x: r.x, y: r.y };
    };
    return {
      isPreviewOpenClass: html.classList.contains('is-preview-open'),
      dialogOpen: Boolean(dlg?.open),
      expanded: dlg?.getAttribute('data-expanded') === 'true',
      mode: wrap?.getAttribute('data-viewport-mode') || null,
      status: statusDot?.getAttribute('data-status') || null,
      loaderHidden: Boolean(loader?.hidden),
      fallbackHidden: Boolean(fallback?.hidden),
      switcherVisible: switcher ? getComputedStyle(switcher).display !== 'none' : false,
      iframeCount: dlg ? dlg.querySelectorAll('iframe').length : 0,
      iframeLoadedClass: Boolean(iframe?.classList.contains('is-loaded')),
      iframeLoadingAttr: iframe?.getAttribute('loading') || iframe?.loading || null,
      iframeTransform: iframe ? getComputedStyle(iframe).transform : null,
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

  const embeddableSlugs = Object.values(manifest.entries)
    .filter((e) => e.mode === 'iframe')
    .map((e) => e.slug);
  assert.ok(embeddableSlugs.length > 0, 'Expected at least 1 embeddable preview entry in manifest');
  console.log(`[verify-previews] Manifest loaded: ${embeddableSlugs.length} embeddable (${embeddableSlugs.join(', ')})`);

  const { server, port } = await startDistServer();
  const baseUrl = `http://127.0.0.1:${port}/portfolio/`;
  let browser = null;

  try {
    browser = await launchBrowser();

    // =========================================================================
    // 1. DESKTOP (1440x900): Full lifecycle, 1:1 geometry, Mobile 390px, Expand, Reload, ⌘K, i18n, Offline fallback
    // =========================================================================
    {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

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
        await btn.click();

        await page.waitForSelector('[data-preview-dialog][open] iframe.preview-iframe.is-loaded', { timeout: 14000 });
        await page.waitForTimeout(300);

        const m = await readPreviewMetrics(page);
        assert.equal(m.dialogOpen, true, `[${name}] dialog must be open`);
        assert.equal(m.isPreviewOpenClass, true, `[${name}] html.is-preview-open must be set`);
        assert.equal(m.status, 'live', `[${name}] status must be live`);
        assert.equal(m.loaderHidden, true, `[${name}] loader must hide after load`);
        assert.equal(m.fallbackHidden, true, `[${name}] fallback must remain hidden`);
        assert.equal(m.iframeLoadingAttr, 'eager', `[${name}] iframe must load eagerly on demand`);
        assert.equal(m.iframeTransform, 'none', `[${name}] iframe must render 1:1 with transform: none`);
        assert.ok(m.iframeRect.w >= 1100, `[${name}] Desktop 1440 iframe width (${m.iframeRect.w}) must be >= 1100px`);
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

          // Return to Desktop mode and test Expand / Restore
          await page.locator('[data-preview-mode="desktop"]').click();
          await page.waitForTimeout(300);
          const beforeW = (await readPreviewMetrics(page)).dlgRect.w;
          await page.locator('[data-preview-expand]').click();
          await page.waitForTimeout(350);
          const expandedM = await readPreviewMetrics(page);
          assert.equal(expandedM.expanded, true, 'Dialog should enter expanded state');
          assert.ok(expandedM.dlgRect.w > beforeW, `Expanded width (${expandedM.dlgRect.w}) must exceed default (${beforeW})`);
          await page.locator('[data-preview-expand]').click();
          await page.waitForTimeout(300);
          assert.equal((await readPreviewMetrics(page)).expanded, false, 'Dialog should restore default size');

          // Test Reload button
          await page.locator('[data-preview-reload]').click();
          await page.waitForSelector('[data-preview-dialog][open] iframe.preview-iframe.is-loaded', { timeout: 14000 });
          assert.equal((await readPreviewMetrics(page)).status, 'live', 'Reload must return to live status');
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
      await context.setOffline(true);
      await visibleBtns[0].click();
      await page.waitForSelector('[data-preview-fallback]:not([hidden])', { timeout: 5000 });
      await page.waitForTimeout(320);
      const fbM = await readPreviewMetrics(page);
      assert.equal(fbM.status, 'error', 'Offline open must immediately transition to error fallback');
      assert.equal(fbM.fallbackHidden, false, 'Fallback overlay must be visible when offline');
      await maybeShot(page, 'after-desktop-offline-fallback');

      await context.setOffline(false);
      await page.locator('[data-preview-retry]').click();
      await page.waitForSelector('[data-preview-dialog][open] iframe.preview-iframe.is-loaded', { timeout: 14000 });
      assert.equal((await readPreviewMetrics(page)).status, 'live', 'Retry after reconnecting must load live preview');
      await page.locator('[data-preview-close]').click();

      assert.equal(pageErrors.length, 0, `Unexpected desktop pageerrors: ${pageErrors.join(' | ')}`);
      await context.close();
      console.log('[verify-previews] PASS Desktop (1440x900) — all embeds, 390px device frame, Expand, Reload, ⌘K, i18n, Offline+Retry');
    }

    // =========================================================================
    // 2. LAPTOP (1280x720): Full width 1:1 without pillarboxes
    // =========================================================================
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.goto(baseUrl, { waitUntil: 'networkidle' });
      const firstBtn = page.locator('[data-preview-btn]:not([hidden])').first();
      const name = await firstBtn.getAttribute('data-preview-name');
      await firstBtn.click();
      await page.waitForSelector('[data-preview-dialog][open] iframe.preview-iframe.is-loaded', { timeout: 14000 });
      await page.waitForTimeout(300);

      const m = await readPreviewMetrics(page);
      assert.equal(m.iframeTransform, 'none', 'Laptop 1280x720 must render 1:1 with transform: none');
      assert.ok(m.iframeRect.w >= 1150, `Laptop 1280x720 iframe width (${m.iframeRect.w}) must fill modal without dead pillarboxes`);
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
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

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
  console.error('[verify-previews] FAIL:', err);
  process.exit(1);
});
