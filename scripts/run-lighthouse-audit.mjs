import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const TARGET_URL =
  process.argv[2] ||
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}/` : '') ||
  'https://arixlariel.vercel.app/';
const OUTPUT_DIR = '/tmp/lighthouse-reports';
const STRICT_MODE = process.env.LIGHTHOUSE_STRICT !== '0';
const MAX_RUNS = Math.max(1, Math.min(5, Number(process.env.LIGHTHOUSE_MAX_RUNS || 3) || 3));

function sanitizeAnnotation(value) {
  return String(value ?? '')
    .replace(/%/g, '%25')
    .replace(/\r/g, '%0D')
    .replace(/\n/g, '%0A')
    .slice(0, 700);
}

function annotate(level, title, message) {
  process.stdout.write(`::${level} title=${sanitizeAnnotation(title)}::${sanitizeAnnotation(message)}\n`);
}

async function waitForFreshDeployment(baseUrl) {
  const expectedSha = (process.env.EXPECTED_SHA || '').trim().slice(0, 7);
  const maxAttempts = 20;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const pageRes = await fetch(`${baseUrl}?cb=${Date.now()}`, { cache: 'no-store' });
      if (pageRes.ok) {
        const html = await pageRes.text();
        if (expectedSha) {
          if (html.includes(`data-built-sha="${expectedSha}"`)) {
            console.log(`Fresh deploy ${expectedSha} confirmed on attempt ${attempt}`);
            return;
          }
        } else if (html.includes('site.webmanifest')) {
          console.log(`Fresh deploy confirmed on attempt ${attempt}`);
          return;
        }
      }
    } catch {}
    if (attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
  console.warn('Proceeding after deployment propagation wait window');
}

function summarizeInsightRow(item) {
  if (!item || typeof item !== 'object') return String(item ?? '');
  if (item.node?.selector || item.node?.snippet) {
    const extra = item.score !== undefined ? `(${Number(item.score).toFixed(3)})` : '';
    return `${item.node.selector || item.node.snippet.slice(0, 80)}${extra}`;
  }
  if (item.source?.url || item.source?.line !== undefined) {
    return `${item.source.url?.slice(-45) || 'inline'}:${item.source.line}:${item.source.column} (${item.reflowTime ?? ''}ms)`;
  }
  if (item.url) {
    return `${item.url.slice(-55)} (${item.wastedBytes ?? item.totalBytes ?? item.wastedMs ?? ''})`;
  }
  if (item.value?.type === 'table' && Array.isArray(item.value.items)) {
    return item.value.items.slice(0, 4).map(summarizeInsightRow).join(' ; ');
  }
  if (item.description) return String(item.description).slice(0, 110);
  if (item.reason) return String(item.reason).slice(0, 110);
  return JSON.stringify(item).slice(0, 120);
}

function extractItemSummary(audit) {
  const details = audit?.details;
  if (!details) return '';
  if (Array.isArray(details.items) && details.items.length > 0) {
    return details.items.slice(0, 5).map(summarizeInsightRow).filter(Boolean).join(' | ');
  }
  return '';
}

function medianOf(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
}

function runSinglePass(preset, chromePath, attempt) {
  const outPath = path.join(OUTPUT_DIR, `lh-${preset}-run${attempt}.json`);
  const lighthouseCli = path.resolve('node_modules/lighthouse/cli/index.js');
  const args = [
    lighthouseCli,
    TARGET_URL,
    '--output=json',
    `--output-path=${outPath}`,
    '--quiet',
    '--chrome-flags=--headless=new --no-sandbox --disable-dev-shm-usage --disable-gpu',
  ];
  if (preset === 'desktop') {
    args.push('--preset=desktop');
  }

  console.log(`\n=== Running Lighthouse (${preset}, pass ${attempt}/${MAX_RUNS}) against ${TARGET_URL} ===`);
  execFileSync(process.execPath, args, {
    stdio: 'inherit',
    env: { ...process.env, CHROME_PATH: chromePath },
  });

  const lhr = JSON.parse(fs.readFileSync(outPath, 'utf8'));
  const cats = lhr.categories || {};
  const scores = {
    performance: Math.round((cats.performance?.score ?? 0) * 100),
    accessibility: Math.round((cats.accessibility?.score ?? 0) * 100),
    bestPractices: Math.round((cats['best-practices']?.score ?? 0) * 100),
    seo: Math.round((cats.seo?.score ?? 0) * 100),
  };

  const audits = lhr.audits || {};
  const metrics = {
    fcp: audits['first-contentful-paint']?.displayValue || '-',
    lcp: audits['largest-contentful-paint']?.displayValue || '-',
    tbt: audits['total-blocking-time']?.displayValue || '-',
    cls: audits['cumulative-layout-shift']?.displayValue || '-',
    si: audits['speed-index']?.displayValue || '-',
    dom: audits['dom-size']?.displayValue || audits['dom-size-insight']?.displayValue || '-',
  };

  const failingAudits = Object.entries(audits)
    .filter(([, a]) => a && typeof a.score === 'number' && a.score < 1)
    .sort(([, a], [, b]) => a.score - b.score);

  console.log(
    `[${preset.toUpperCase()} #${attempt}] Perf=${scores.performance} A11y=${scores.accessibility} BP=${scores.bestPractices} SEO=${scores.seo}` +
      ` | FCP=${metrics.fcp} LCP=${metrics.lcp} TBT=${metrics.tbt} CLS=${metrics.cls} SI=${metrics.si}`,
  );

  return { preset, scores, metrics, failingAudits };
}

function runSinglePreset(preset, chromePath) {
  const passes = [];
  for (let attempt = 1; attempt <= MAX_RUNS; attempt++) {
    const pass = runSinglePass(preset, chromePath, attempt);
    passes.push(pass);
    const all100 = Object.values(pass.scores).every((v) => v >= 100);
    if (all100 && attempt === 1) {
      break;
    }
  }

  const medianScores = {
    performance: medianOf(passes.map((p) => p.scores.performance)),
    accessibility: medianOf(passes.map((p) => p.scores.accessibility)),
    bestPractices: medianOf(passes.map((p) => p.scores.bestPractices)),
    seo: medianOf(passes.map((p) => p.scores.seo)),
  };

  // Pick representative pass closest to median performance for detailed diagnostics
  const representative = [...passes].sort(
    (a, b) =>
      Math.abs(a.scores.performance - medianScores.performance) -
      Math.abs(b.scores.performance - medianScores.performance),
  )[0];
  const metrics = representative.metrics;
  const failingAudits = representative.failingAudits;

  const summaryMsg =
    `Perf=${medianScores.performance} A11y=${medianScores.accessibility} BP=${medianScores.bestPractices} SEO=${medianScores.seo}` +
    ` (median of ${passes.length} pass${passes.length > 1 ? 'es' : ''})` +
    ` | FCP=${metrics.fcp} LCP=${metrics.lcp} TBT=${metrics.tbt} CLS=${metrics.cls} SI=${metrics.si} DOM=${metrics.dom}`;
  console.log(`[${preset.toUpperCase()} FINAL] ${summaryMsg}`);
  annotate('notice', `Lighthouse ${preset.toUpperCase()} Summary`, summaryMsg);

  console.log(`[${preset.toUpperCase()}] Audits with score < 1: ${failingAudits.length}`);
  if (failingAudits.length > 0) {
    const compactAll = failingAudits
      .map(([id, a]) => `${id}(${Math.round(a.score * 100)}${a.displayValue ? `:${a.displayValue}` : ''})`)
      .join(', ');
    annotate('notice', `Lighthouse ${preset.toUpperCase()} Failing Audits (${failingAudits.length})`, compactAll);
  }

  for (const [id, audit] of failingAudits.slice(0, 5)) {
    const itemSummary = extractItemSummary(audit);
    const detailLine = [
      `score=${Math.round(audit.score * 100)}`,
      audit.title,
      audit.displayValue || '',
      itemSummary,
    ]
      .filter(Boolean)
      .join(' | ');
    console.log(`  - [${id}] ${detailLine}`);
    annotate('warning', `LH ${preset}: ${id}`, detailLine);
  }

  return { preset, scores: medianScores, metrics, failingCount: failingAudits.length };
}

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  await waitForFreshDeployment(TARGET_URL);

  const chromePath = chromium.executablePath();
  if (!chromePath || !fs.existsSync(chromePath)) {
    throw new Error(`Chromium executable not found at: ${chromePath}`);
  }

  const results = [runSinglePreset('mobile', chromePath), runSinglePreset('desktop', chromePath)];
  const anySub100 = results.some((r) =>
    Object.values(r.scores).some((val) => val < 100),
  );

  if (anySub100) {
    const msg = 'One or more Lighthouse categories scored below 100.';
    console.warn(`\nWARN: ${msg}`);
    if (STRICT_MODE) {
      process.exitCode = 1;
    }
  } else {
    console.log('\nPASS: 100/100 across Performance, Accessibility, Best Practices, and SEO on Mobile and Desktop!');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
