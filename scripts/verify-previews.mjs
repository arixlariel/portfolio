#!/usr/bin/env node
/**
 * Suite E2E Playwright para verificar el Studio Portfolio:
 *  - Verifica dist/preview-manifest.json
 *  - Verifica Knockout Card (entrada derecha, expulsión izquierda, regreso con ← Volver, botón Web ↗ sin PreviewModal 1:1)
 *  - Verifica sección Goodies (#goodies) y traducción EN/ES (EN por defecto, sin VHDL)
 *  - Verifica fundido a negro silencioso en Contact (#contact -> body.is-quiet)
 *  - Verifica CV Dialog nativo (<dialog closedby="any">) y cursor alien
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

    // 1. DESKTOP (1440x900): Full Studio Flow (Knockout, Preview 1:1, Goodies, Quiet Contact, ES/EN, CV Dialog, Offline+Retry)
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

      // Button collision disabled: hovering a centered button away from viewport borders must NOT trigger dodging
      const chaosBtn = page.locator('[data-chaos-shuffle]');
      await chaosBtn.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      const chaosBtnBox = await chaosBtn.boundingBox();
      assert.ok(chaosBtnBox, 'Expected [data-chaos-shuffle] boundingBox');
      await page.mouse.move(chaosBtnBox.x + chaosBtnBox.width / 2, chaosBtnBox.y + chaosBtnBox.height / 2, { steps: 8 });
      await page.waitForTimeout(160);
      const btnDodging = await page.evaluate(() => document.getElementById('psychedelic-cursor')?.dataset.dodging || '0');
      assert.equal(btnDodging, '0', 'Psychedelic alien must NOT collide with clickable buttons');
      await page.evaluate(() => window.scrollTo(0, 0));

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
      const superHandle = await page.waitForFunction(
        () => {
          const mode = document.getElementById('psychedelic-cursor')?.dataset.specialMode;
          return mode === 'superstar' ? mode : null;
        },
        undefined,
        { timeout: 6000 },
      );
      const superMode = await superHandle.jsonValue();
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
      const dizzyHandle = await page.waitForFunction(
        () => {
          const mode = document.getElementById('psychedelic-cursor')?.dataset.specialMode;
          return mode === 'dizzy' ? mode : null;
        },
        undefined,
        { timeout: 6000 },
      );
      const dizzyMode = await dizzyHandle.jsonValue();
      assert.equal(dizzyMode, 'dizzy', 'Vigorous mouse shake must trigger dizzy spiral transformation');
      await maybeShot(page, 'desktop-cursor-dizzy');

      // HUD geometry + WCAG 2.5.3 + ES/EN sizing & dual-color thumb check
      const langAria = await page.locator('[data-lang-toggle]').getAttribute('aria-label');
      assert.ok(langAria && langAria.includes('EN / ES'), `Expected lang toggle aria-label to include "EN / ES", got: ${langAria}`);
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
      assert.ok(hudMetrics.lang && hudMetrics.brand, 'Expected HUD brand and lang toggle to render');
      assert.equal(Boolean(hudMetrics.cv), false, 'HUD must not render CV button');
      assert.ok(hudMetrics.lang.height >= 38, `Expected ES/EN height >= 38px, got ${hudMetrics.lang.height}`);
      assert.ok(hudMetrics.lang.width >= 96, `Expected ES/EN width >= 96px, got ${hudMetrics.lang.width}`);
      assert.ok(hudMetrics.brand.right < hudMetrics.lang.left, 'Brand and ES/EN controls must not overlap');
      assert.ok(hudMetrics.lang.right <= hudMetrics.vw, 'ES/EN toggle must stay inside viewport');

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
        { timeout: 15000 },
      );
      const rowDodging = await page.evaluate(() => document.getElementById('psychedelic-cursor')?.dataset.dodging || '0');
      assert.equal(rowDodging, '0', 'Psychedelic alien must NOT collide with project rows');
      await maybeShot(page, 'desktop-works');

      const rowDescChecks = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('[data-work-row] .row-desc')).map((el) => {
          const text = (el.textContent || '').trim();
          const esText = (el.getAttribute('data-desc-es') || '').trim();
          return {
            text,
            esText,
            clipped: el.scrollHeight > el.clientHeight + 1,
          };
        });
      });
      for (const item of rowDescChecks) {
        assert.ok(!item.clipped, `Row description must fit completely without clamping: "${item.text.slice(0, 40)}"`);
        assert.ok(!item.text.endsWith('.'), `Row description must not end with a period: "${item.text}"`);
        assert.ok(!item.esText.includes('¡') && !item.esText.endsWith('.'), `ES row description must not contain ¡ or trailing period: "${item.esText}"`);
      }

      const firstEmbedSlug = embeddableEntries.find((e) => e.slug !== 'dr8p')?.slug || embeddableEntries[0].slug;
      const targetRow = page.locator('[data-work-row]').filter({ hasText: new RegExp(firstEmbedSlug, 'i') }).first();
      await targetRow.scrollIntoViewIfNeeded();
      await targetRow.click();
      await page.waitForSelector('#knockout-card.is-open', { timeout: 12000 });
      await page.waitForTimeout(350);

      const koDescText = await page.locator('#ko-desc').innerText();
      assert.ok(!koDescText.trim().endsWith('.'), `Knockout preview description must not end with a period: "${koDescText}"`);

      const knockedCount = await page.locator('[data-work-row].is-knocked').count();
      assert.ok(knockedCount >= 1, `Expected overlapping rows to be knocked out, got ${knockedCount}`);
      const koCentering = await page.evaluate(() => {
        const card = document.getElementById('knockout-card');
        if (!card) return null;
        const cTop = card.offsetTop;
        const cBottom = cTop + card.offsetHeight;
        let aboveBottom = null;
        let belowTop = null;
        document.querySelectorAll('[data-work-row]').forEach((el) => {
          if (el.classList.contains('is-knocked')) return;
          const rTop = el.offsetTop;
          const rBottom = rTop + el.offsetHeight;
          if (rBottom <= cTop) {
            aboveBottom = aboveBottom === null ? rBottom : Math.max(aboveBottom, rBottom);
          } else if (rTop >= cBottom) {
            belowTop = belowTop === null ? rTop : Math.min(belowTop, rTop);
          }
        });
        if (aboveBottom === null || belowTop === null) return { skipped: true };
        return { skipped: false, topGap: cTop - aboveBottom, bottomGap: belowTop - cBottom };
      });
      if (koCentering && !koCentering.skipped) {
        assert.ok(
          Math.abs(koCentering.topGap - koCentering.bottomGap) <= 2,
          `Knockout Card must be centered between upper/lower rows (topGap=${koCentering.topGap}, bottomGap=${koCentering.bottomGap})`,
        );
      }
      await maybeShot(page, 'desktop-knockout');

      // Clicking outside Knockout Card must dismiss it and return all rows
      await page.locator('#works-heading').click();
      await page.waitForFunction(
        () => !document.getElementById('knockout-card')?.classList.contains('is-open'),
        undefined,
        { timeout: 10000 },
      );
      assert.equal(await page.locator('[data-work-row].is-knocked').count(), 0, 'Outside click must dismiss Knockout Card and restore rows');

      // Reopen Knockout Card to verify Web ↗ button and absence of 1:1 preview modal
      await targetRow.click();
      await page.waitForSelector('#knockout-card.is-open', { timeout: 10000 });
      await page.waitForTimeout(220);

      const koMeta = await page.evaluate(() => ({
        webText: document.getElementById('ko-web')?.textContent?.trim() || '',
        hasPreviewBtn: Boolean(document.getElementById('ko-preview')),
        hasPreviewDialog: Boolean(document.querySelector('[data-preview-dialog]')),
        langOrder: Array.from(document.querySelectorAll('.lang-slider-opt')).map((el) => el.textContent?.trim()),
        hasVhdl: /\bVHDL\b/i.test(document.body.innerText),
      }));
      assert.equal(koMeta.webText, 'Web ↗', `Expected #ko-web text to be "Web ↗", got "${koMeta.webText}"`);
      assert.equal(koMeta.hasPreviewBtn, false, '1:1 preview button must be completely removed');
      assert.equal(koMeta.hasPreviewDialog, false, 'PreviewModal dialog must be completely removed');
      assert.deepEqual(koMeta.langOrder, ['EN', 'ES'], 'Language slider must put EN first');
      assert.equal(koMeta.hasVhdl, false, 'VHDL must be removed from the page');

      await page.locator('#ko-back').click();
      await page.waitForFunction(
        () => !document.getElementById('knockout-card')?.classList.contains('is-open'),
        undefined,
        { timeout: 12000 },
      );
      const remainingKnocked = await page.locator('[data-work-row].is-knocked').count();
      assert.equal(remainingKnocked, 0, 'All knocked rows must return after clicking Back');

      // Goodies section check (corkboard pinboard, draggable infinite ribbons, shuffle & pause controls)
      await page.locator('#goodies').scrollIntoViewIfNeeded();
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
      assert.equal(await page.locator('#goodies [data-cv-highlight-idx]').count(), 14, 'Goodies must render all 14 highlights');
      assert.equal(await page.locator('#goodies [data-cv-lang-idx]').count(), 3, 'Goodies must render all 3 languages');
      assert.equal(await page.locator('#goodies [data-cv-exp-idx]').count(), 5, 'Goodies must render all 5 experience items');
      assert.equal(await page.locator('#goodies [data-cv-edu-idx]').count(), 5, 'Goodies must render all 5 education items');
      assert.equal(await page.locator('[data-pinboard] .pushpin').count(), 10, 'Pinboard must render 10 pushpins for Experience + Education notes');
      assert.equal(await page.locator('#goodies [data-print-cv]').count(), 0, 'Download PDF button must not appear inside Goodies header');
      const goodiesTag = await page.locator('#goodies [data-i18n="goodiesTag"]').textContent();
      assert.equal(goodiesTag?.trim(), '02 // GOODIES', 'Section tag must be renamed to "02 // GOODIES"');
      const eduTitleEnInit = await page.locator('#goodies [data-i18n="goodiesEducationTitle"]').textContent();
      assert.equal(eduTitleEnInit?.trim(), 'Education', 'Default language must be English ("Education")');
      const highlightOrder = await page.locator('#goodies [data-cv-highlight-idx] [data-cv-highlight-label]').allTextContents();
      assert.ok(
        highlightOrder.indexOf('AutoCAD') < highlightOrder.indexOf('Microsoft Project'),
        `Expected AutoCAD before Microsoft Project, got: ${highlightOrder.join(', ')}`,
      );
      assert.ok(
        highlightOrder.includes('WebGL') && highlightOrder.includes('Vercel'),
        `Expected "WebGL" and "Vercel" in highlights, got: ${highlightOrder.join(', ')}`,
      );
      assert.ok(
        !highlightOrder.includes('Languages') && !highlightOrder.includes('Idiomas'),
        `Highlight ribbons must not contain Languages/Idiomas, got: ${highlightOrder.join(', ')}`,
      );
      const langDetailsText = await page.locator('#goodies [data-cv-lang-details]').allTextContents();
      assert.ok(
        langDetailsText.some((t) => t.includes('Mother tongue')),
        `Expected "Mother tongue" in languages details, got: ${langDetailsText.join(', ')}`,
      );
      assert.equal(
        langDetailsText.some((t) => /mother language/i.test(t)),
        false,
        'Must not contain "Mother language"',
      );
      assert.equal(
        await page.locator('#works-heading[data-magnetic]').count(),
        1,
        '01 // PROJECTS tag must have data-magnetic',
      );
      assert.equal(
        await page.locator('#goodies [data-i18n="goodiesTag"][data-magnetic]').count(),
        1,
        '02 // GOODIES tag must have data-magnetic',
      );
      const expSerials = await page.locator('#goodies [data-cv-exp-idx] .stub-serial').allTextContents();
      assert.deepEqual(expSerials.map((s) => s.trim()), ['EXP·05', 'EXP·04', 'EXP·03', 'EXP·02', 'EXP·01'], 'Experience serials must count down from newest (05) to oldest (01)');
      const eduSerials = await page.locator('#goodies [data-cv-edu-idx] .stub-serial').allTextContents();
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
        const firstNote = document.querySelector('#goodies [data-cv-exp-idx="0"]');
        if (!(btn instanceof HTMLElement)) return null;
        const rot0 = firstNote instanceof HTMLElement ? firstNote.style.getPropertyValue('--rot') : '';
        btn.click();
        const rot1 = firstNote instanceof HTMLElement ? firstNote.style.getPropertyValue('--rot') : '';
        btn.click();
        const rot2 = firstNote instanceof HTMLElement ? firstNote.style.getPropertyValue('--rot') : '';
        return {
          shuffled: document.getElementById('chaos-board')?.getAttribute('data-shuffled') || '0',
          hudQuake: document.documentElement.classList.contains('is-chaos-quake'),
          sectionShaken: document.getElementById('goodies')?.classList.contains('is-chaos-shaken'),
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
      await maybeShot(page, 'desktop-goodies');

      // Profile description must end with a period
      const aboutText = (await page.locator('#goodies .chaos-about').textContent())?.trim() || '';
      assert.ok(aboutText.length > 20 && aboutText.endsWith('.'), `Profile description must end with a period: ${aboutText}`);

      // Wait for chaos quake animation to settle before measuring pinboard geometry
      await page.waitForFunction(
        () => !document.getElementById('goodies')?.classList.contains('is-chaos-shaken'),
        undefined,
        { timeout: 10000 },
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
      assert.equal(await page.locator('.hud-actions .hud-cv-btn').count(), 0, 'HUD must not render CV button');
      assert.equal(await page.locator('[data-open-cv-dialog]').count(), 0, 'Dossier CV button must be removed');
      const pdfBtnVisible = await page.locator('.quiet-pdf-btn').isVisible();
      assert.equal(pdfBtnVisible, true, 'Footer PDF download button must be visible');
      assert.equal(await page.locator('[data-pdf-lang-badge]').count(), 0, 'PDF button must not show language badge');

      // Clicking brand logo must scroll to top without adding #top to URL hash
      await page.locator('.hud-brand').click();
      await page.waitForTimeout(160);
      const hashAfterBrandClick = await page.evaluate(() => window.location.hash);
      assert.equal(hashAfterBrandClick, '', 'Clicking brand must not add #top to URL hash');

      const ribbonCheck = await page.evaluate(() => {
        const bStickers = Array.from(document.querySelectorAll('.ribbon-b [data-cv-highlight-idx]'));
        const allLabels = Array.from(document.querySelectorAll('[data-cv-highlight-idx] [data-cv-highlight-label]')).map((el) => el.textContent?.trim());
        const webgl = bStickers.find((el) => el.textContent?.trim() === 'WebGL');
        const vercel = bStickers.find((el) => el.textContent?.trim() === 'Vercel');
        const tech = document.querySelector('.k-sticker-tech');
        return {
          hasResend: allLabels.some((t) => /resend/i.test(t || '')),
          hasWebglInB: Boolean(webgl),
          hasVercelInB: Boolean(vercel),
          webglBg: webgl ? getComputedStyle(webgl).backgroundColor : '',
          vercelBg: vercel ? getComputedStyle(vercel).backgroundColor : '',
          techBg: tech ? getComputedStyle(tech).backgroundColor : '',
        };
      });
      assert.equal(ribbonCheck.hasResend, false, 'Ribbons must not contain Resend');
      assert.equal(ribbonCheck.hasWebglInB, true, 'Bottom ribbon (.ribbon-b) must contain WebGL');
      assert.equal(ribbonCheck.hasVercelInB, true, 'Bottom ribbon (.ribbon-b) must contain Vercel');
      assert.equal(ribbonCheck.webglBg, ribbonCheck.vercelBg, 'WebGL and Vercel pills must share the same color');
      assert.notEqual(ribbonCheck.webglBg, ribbonCheck.techBg, 'WebGL/Vercel color must be distinct from tech pills');

      const contactStatementEnInit = (await page.locator('.quiet-statement').textContent())?.replace(/\s+/g, ' ').trim() || '';
      assert.ok(
        contactStatementEnInit.includes("Less noise, more building: one email and we're on.") && !contactStatementEnInit.includes('Say hi!'),
        `Expected default EN contact statement without Say hi!, got: ${contactStatementEnInit}`,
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

      // 0) Typing and clearing email + blurring must NOT show validation errors before submit
      await page.fill('#contact-email', 'abc');
      await page.fill('#contact-email', '');
      await page.locator('#contact-email').blur();
      assert.equal(
        await page.locator('#contact-email.is-invalid').count(),
        0,
        'Clearing email before submit must NOT show validation error',
      );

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
      const contactSuccessState = await (
        await page.waitForFunction(
          () => {
            const status = document.querySelector('[data-contact-status]');
            if (status?.getAttribute('data-state') !== 'success') return false;
            const toast = document.getElementById('studio-toast');
            return {
              statusText: status.textContent?.trim() || '',
              toastVisible: Boolean(toast?.classList.contains('is-visible')),
            };
          },
          undefined,
          { timeout: 12000 },
        )
      ).jsonValue();
      assert.equal(
        contactSuccessState.statusText,
        '',
        'Contact form must not render inline status text below submit button on success',
      );
      assert.equal(
        contactSuccessState.toastVisible,
        true,
        'Contact form success must show toast notification',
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
      const contactErrorState = await (
        await page.waitForFunction(
          () => {
            const status = document.querySelector('[data-contact-status]');
            if (status?.getAttribute('data-state') !== 'error') return false;
            const toast = document.getElementById('studio-toast');
            return {
              statusText: status.textContent?.trim() || '',
              toastVisible: Boolean(toast?.classList.contains('is-visible')),
            };
          },
          undefined,
          { timeout: 12000 },
        )
      ).jsonValue();
      assert.equal(
        contactErrorState.statusText,
        '',
        'Contact form must not render inline status text below submit button on error',
      );
      assert.equal(
        contactErrorState.toastVisible,
        true,
        'Contact form error must show toast notification',
      );
      const fallbackHref = await page.locator('[data-contact-mailto]:not([hidden])').getAttribute('href');
      assert.ok(
        fallbackHref?.startsWith('mailto:') && fallbackHref.includes('Consulta'),
        `Expected pre-filled mailto fallback link, got: ${fallbackHref}`,
      );
      await page.unroute('**/api/contact');

      // EN -> ES switch check + single-line Goodies header in Spanish
      await page.locator('[data-lang-toggle]').click();
      await page.waitForTimeout(180);
      const contactStatementEs = (await page.locator('.quiet-statement').textContent())?.replace(/\s+/g, ' ').trim() || '';
      assert.ok(
        contactStatementEs.includes('Menos ruido, más proyectos: un correo y empezamos.') && !contactStatementEs.includes('¡Di hola!'),
        `Expected updated ES contact statement without ¡Di hola!, got: ${contactStatementEs}`,
      );
      const firstRowDescEs = (await page.locator('[data-work-row="0"] .row-desc').textContent())?.trim() || '';
      assert.ok(firstRowDescEs.length > 0, 'Spanish repo description must be populated');
      const goodiesEsMetrics = await page.evaluate(() => {
        const heading = document.getElementById('goodies-heading')?.getBoundingClientRect();
        const actions = document.querySelector('.goodies-head-actions')?.getBoundingClientRect();
        return {
          headingText: document.getElementById('goodies-heading')?.textContent?.trim() || '',
          eduTitle: document.querySelector('#goodies [data-i18n="goodiesEducationTitle"]')?.textContent?.trim() || '',
          sameRow: Boolean(heading && actions && actions.top < heading.bottom && heading.right <= actions.left + 2),
        };
      });
      assert.equal(goodiesEsMetrics.headingText, 'Sobre mí, sin rodeos.');
      assert.equal(goodiesEsMetrics.eduTitle, 'Educación', 'Education section title in ES must be "Educación"');
      assert.equal(goodiesEsMetrics.sameRow, true, 'Spanish Goodies heading and actions must stay on a single row on desktop');

      // Cartoon anger emote inside Knockout Card + non-selectable body text
      assert.equal(await page.locator('#knockout-card .ko-anger-emote').count(), 1, 'Knockout Card must include comic anger emote');
      const selectCheck = await page.evaluate(() => {
        const emailInput = document.querySelector('#contact input[type="email"]');
        return {
          bodyUserSelect: getComputedStyle(document.body).userSelect || getComputedStyle(document.body).webkitUserSelect,
          inputUserSelect: emailInput ? (getComputedStyle(emailInput).userSelect || getComputedStyle(emailInput).webkitUserSelect) : '',
        };
      });
      assert.equal(selectCheck.bodyUserSelect, 'none', 'Studio text must be non-selectable (user-select: none)');
      assert.equal(selectCheck.inputUserSelect, 'text', 'Contact inputs must remain selectable');

      assert.equal(pageErrors.length, 0, `Unexpected desktop pageerrors: ${pageErrors.join(' | ')}`);
      await context.close();
      console.log('[verify-previews] PASS Desktop (1440x900) — Knockout, Goodies, Quiet Contact, EN/ES, CV Dialog');
    }

    // 2. MOBILE (390x844): Responsive layout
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
        const heroAccent = document.querySelector('.hero-title-accent')?.getBoundingClientRect();
        const heroSpans = [...document.querySelectorAll('.hero-title span')].map((el) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth };
        });
        const chaosBtn = document.querySelector('[data-chaos-shuffle]');
        const toggleBtn = document.querySelector('[data-ribbons-toggle]');
        return {
          overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          brand,
          lang,
          cv,
          heroAccent,
          heroSpans,
          chaosHasSvg: Boolean(chaosBtn?.querySelector('svg')),
          chaosText: chaosBtn?.textContent?.trim() || '',
          toggleHasSvg: Boolean(toggleBtn?.querySelector('svg')),
          toggleText: toggleBtn?.textContent?.trim() || '',
          vw: window.innerWidth,
        };
      });
      assert.equal(mobHud.overflowX, false, 'Mobile 390px must have zero horizontal overflow');
      assert.ok(mobHud.heroSpans.length >= 2, 'Expected hero title lines');
      for (const span of mobHud.heroSpans) {
        assert.ok(span.left >= 0 && span.right <= mobHud.vw, `Hero title line overflowed mobile viewport: right=${span.right} vw=${mobHud.vw}`);
        assert.ok(span.scrollWidth <= span.clientWidth + 1, `Hero title line clipped horizontally: scrollWidth=${span.scrollWidth} clientWidth=${span.clientWidth}`);
      }
      assert.ok(mobHud.brand && mobHud.lang, 'Expected mobile HUD brand and lang toggle');
      assert.equal(Boolean(mobHud.cv), false, 'Mobile HUD must not render CV button');
      assert.ok(mobHud.brand.right < mobHud.lang.left, 'Mobile brand and ES/EN must not overlap');
      assert.ok(mobHud.lang.right <= mobHud.vw, 'Mobile ES/EN toggle must stay inside viewport');
      assert.equal(mobHud.chaosHasSvg, true, 'Chaos button must render custom SVG icon');
      assert.equal(mobHud.chaosText.includes('⚡'), false, 'Chaos button must not contain ⚡ emoji');
      assert.equal(mobHud.toggleHasSvg, true, 'Pause/play button must render custom SVG icon');
      assert.equal(/[⏸▶]/.test(mobHud.toggleText), false, 'Pause/play button must not contain emoji characters');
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
        const footLinks = Array.from(document.querySelectorAll('.quiet-foot a')).map((el) => el.getBoundingClientRect());
        const pdfBtn = document.querySelector('.quiet-pdf-btn')?.getBoundingClientRect();
        return {
          overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          inViewportX: r ? r.left >= 0 && r.right <= window.innerWidth + 1 : false,
          footSameRow: Boolean(
            footLinks.length >= 2 &&
              pdfBtn &&
              Math.abs(pdfBtn.top - footLinks[0].top) < 12 &&
              Math.abs(pdfBtn.top - footLinks[1].top) < 12 &&
              pdfBtn.right <= window.innerWidth,
          ),
        };
      });
      assert.equal(mobContact.overflowX, false, 'Mobile 390px #contact must have zero horizontal overflow');
      assert.equal(mobContact.inViewportX, true, 'Mobile 390px #contact-form must stay inside viewport');
      assert.equal(mobContact.footSameRow, true, 'Mobile 390px PDF button must sit on same row as GitHub and LinkedIn');
      await maybeShot(page, 'mobile-contact-quiet');

      assert.equal(pageErrors.length, 0, `Unexpected mobile pageerrors: ${pageErrors.join(' | ')}`);
      await context.close();
      console.log('[verify-previews] PASS Mobile (390x844) — responsive layout');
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
