import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const TRANSLATIONS_PATH = path.join(ROOT, 'src', 'data', 'repo-translations.json');
const REPOS_CACHE_PATH = path.join(ROOT, 'src', 'data', 'repos-cache.json');
const REPOS_URL = 'https://api.github.com/user/252066933/repos?per_page=100&sort=created&direction=desc';

function getRepoSlug(name) {
  return (
    String(name || '')
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'repo'
  );
}

async function translateEnToEs(text) {
  const trimmed = String(text || '').trim();
  if (!trimmed) return '';
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=es&dt=t&q=${encodeURIComponent(trimmed)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return trimmed;
    const data = await res.json();
    const translated = Array.isArray(data?.[0])
      ? data[0].map((seg) => (Array.isArray(seg) ? seg[0] || '' : '')).join('').trim()
      : '';
    return translated || trimmed;
  } catch {
    return trimmed;
  }
}

async function main() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'arixlariel-portfolio-sync',
  };
  const token = (process.env.GITHUB_TOKEN || '').trim();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(REPOS_URL, { headers, signal: AbortSignal.timeout(10000) });
  if (!res.ok) {
    console.warn(`GitHub API returned ${res.status}; skipping translation sync.`);
    return;
  }

  const repos = await res.json();
  if (!Array.isArray(repos)) return;

  let current = {};
  try {
    current = JSON.parse(await fs.readFile(TRANSLATIONS_PATH, 'utf8'));
  } catch {
    current = {};
  }

  let changed = false;
  for (const r of repos) {
    if (!r || r.archived || r.disabled) continue;
    const slug = getRepoSlug(r.name);
    const source = String(r.description || '').trim();
    const existing = current[slug];

    if (!source) continue;
    if (existing && existing.source === source && existing.es && existing.en) continue;

    const es = await translateEnToEs(source);
    current[slug] = { source, en: source, es };
    changed = true;
    console.log(`Updated translation for ${slug}`);
  }

  if (changed) {
    await fs.writeFile(TRANSLATIONS_PATH, `${JSON.stringify(current, null, 2)}\n`, 'utf8');
    console.log('Saved updated src/data/repo-translations.json');
  } else {
    console.log('All repository translations are up to date.');
  }

  const activeRepos = repos
    .filter((r) => r && !r.archived && !r.disabled)
    .sort((a, b) => Date.parse(b.created_at || '') - Date.parse(a.created_at || '') || (b.id || 0) - (a.id || 0));

  const cachedRepos = await Promise.all(
    activeRepos.map(async (r) => {
      let languages_map = null;
      if (r.languages_url) {
        try {
          const langRes = await fetch(r.languages_url, { headers, signal: AbortSignal.timeout(5000) });
          if (langRes.ok) languages_map = await langRes.json();
        } catch {
          languages_map = null;
        }
      }
      return {
        id: r.id,
        name: r.name,
        full_name: r.full_name,
        description: r.description,
        html_url: r.html_url,
        homepage: r.homepage,
        archived: Boolean(r.archived),
        disabled: Boolean(r.disabled),
        fork: Boolean(r.fork),
        stargazers_count: r.stargazers_count || 0,
        forks_count: r.forks_count || 0,
        language: r.language || null,
        languages_map,
        topics: Array.isArray(r.topics) ? r.topics : [],
        pushed_at: r.pushed_at,
        updated_at: r.updated_at,
        created_at: r.created_at,
      };
    }),
  );

  await fs.writeFile(REPOS_CACHE_PATH, `${JSON.stringify(cachedRepos, null, 2)}\n`, 'utf8');
  console.log(`Saved src/data/repos-cache.json (${cachedRepos.length} repos)`);
}

main();
