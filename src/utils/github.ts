import { getLanguageColor, siteConfig, withBase } from '@/config/site';
import previewManifestRaw from '@/data/preview-manifest.json';

export type PreviewCapabilityMode = 'iframe' | 'blocked' | 'unavailable';

export interface PreviewManifestEntry {
  slug: string;
  url: string;
  finalUrl: string;
  mode: PreviewCapabilityMode;
  httpStatus: number | null;
  reason?: string;
  checkedAt: string;
}

export interface RepoPreviewInfo {
  available: boolean;
  mode: PreviewCapabilityMode;
  url: string | null;
  reason?: string;
}

export interface LanguageShare {
  name: string;
  bytes: number;
  percent: number;
  color: string;
}

export interface PortfolioRepo {
  id: number;
  name: string;
  fullName: string;
  thumbUrl: string;
  thumbSmallUrl: string;
  thumbAuroraUrl?: string;
  thumbAuroraSmallUrl?: string;
  description: string;
  htmlUrl: string;
  homepage: string | null;
  homepageHost: string | null;
  preview: RepoPreviewInfo;
  isSelfPortfolio: boolean;
  pinned: boolean;
  pinnedOrder: number;
  fork: boolean;
  stars: number;
  forksCount: number;
  primaryLanguage: string | null;
  primaryColor: string;
  languages: LanguageShare[];
  topics: string[];
  pushedAt: string;
  updatedAt: string;
  createdAt: string;
}

export interface GitHubProfile {
  login: string;
  name: string;
  bio: string | null;
  avatarUrl: string;
  htmlUrl: string;
  publicRepos: number;
}

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'arixlariel-portfolio-builder',
  };
  const token = (process.env.GITHUB_TOKEN || '').trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export function getRepoThumbSlug(name: string): string {
  return (
    String(name || '')
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'repo'
  );
}

export function normalizeHomepage(raw?: string | null): string | null {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.href;
  } catch {
    return null;
  }
}

export function formatHomepageHost(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    const cleanPath = u.pathname.replace(/\/+$/, '');
    return `${u.hostname.replace(/^www\./, '')}${cleanPath}`;
  } catch {
    return null;
  }
}

export function isGitHubHostedWeb(url?: string | null): boolean {
  if (!url) return false;
  try {
    const host = new URL(url).hostname.toLowerCase();
    return host === 'github.io' || host.endsWith('.github.io');
  } catch {
    return false;
  }
}

const PREVIEW_MANIFEST_ENTRIES: Record<string, PreviewManifestEntry> =
  ((previewManifestRaw as { entries?: Record<string, PreviewManifestEntry> })?.entries ?? {}) as Record<
    string,
    PreviewManifestEntry
  >;

export function resolveRepoPreview(
  repoName: string,
  homepage: string | null,
  isSelfPortfolio: boolean,
  manifestMap: Record<string, PreviewManifestEntry> = PREVIEW_MANIFEST_ENTRIES,
): RepoPreviewInfo {
  if (isSelfPortfolio) {
    return { available: false, mode: 'blocked', url: null, reason: 'self-portfolio' };
  }
  if (!homepage) {
    return { available: false, mode: 'unavailable', url: null, reason: 'no-homepage' };
  }

  const slug = getRepoThumbSlug(repoName);
  const entry = manifestMap[slug];
  if (entry) {
    if (entry.mode === 'iframe') {
      return {
        available: true,
        mode: 'iframe',
        url: entry.finalUrl || homepage,
      };
    }
    return {
      available: false,
      mode: entry.mode,
      url: entry.finalUrl || homepage,
      reason: entry.reason,
    };
  }

  if (isGitHubHostedWeb(homepage)) {
    return { available: true, mode: 'iframe', url: homepage };
  }
  return { available: false, mode: 'blocked', url: homepage, reason: 'unverified-origin' };
}

async function fetchJsonSafe<T>(url: string, timeoutMs = 8000): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: getAuthHeaders(),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function computeLanguageShares(
  rawLangs: Record<string, number> | null,
  fallbackPrimary: string | null,
): LanguageShare[] {
  if (rawLangs && typeof rawLangs === 'object') {
    const entries = Object.entries(rawLangs).filter(([, b]) => typeof b === 'number' && b > 0);
    const total = entries.reduce((acc, [, b]) => acc + b, 0);
    if (total > 0) {
      const sorted = entries
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([name, bytes]) => ({
          name,
          bytes,
          percent: Math.max(1, Math.round((bytes / total) * 1000) / 10),
          color: getLanguageColor(name),
        }));
      if (sorted.length > 0) return sorted;
    }
  }
  if (fallbackPrimary) {
    return [
      {
        name: fallbackPrimary,
        bytes: 1,
        percent: 100,
        color: getLanguageColor(fallbackPrimary),
      },
    ];
  }
  return [];
}

async function fetchPinnedRepoNames(login: string): Promise<string[]> {
  const token = (process.env.GITHUB_TOKEN || '').trim();
  if (token) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetch('https://api.github.com/graphql', {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: `query($login: String!) { user(login: $login) { pinnedItems(first: 6, types: REPOSITORY) { nodes { ... on Repository { name } } } } }`,
          variables: { login },
        }),
        signal: controller.signal,
      });
      if (res.ok) {
        const payload = (await res.json()) as {
          data?: { user?: { pinnedItems?: { nodes?: Array<{ name?: string }> } } };
        };
        const names = (payload.data?.user?.pinnedItems?.nodes || [])
          .map((n) => String(n?.name || '').trim())
          .filter(Boolean);
        if (names.length > 0) return names;
      }
    } catch {
      // Fallback to public profile HTML scraping
    } finally {
      clearTimeout(timer);
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(`https://github.com/${encodeURIComponent(login)}`, {
      headers: {
        'User-Agent': 'arixlariel-portfolio-builder',
        Accept: 'text/html',
      },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const html = await res.text();
    const escapedLogin = login.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(
      `href="/${escapedLogin}/([^"/]+)"[^>]*class="[^"]*Link[^"]*text-bold[^"]*"`,
      'gi',
    );
    const seen = new Set<string>();
    const ordered: string[] = [];
    for (const match of html.matchAll(regex)) {
      const repoName = decodeURIComponent(match[1] || '').trim();
      const lower = repoName.toLowerCase();
      if (repoName && !seen.has(lower)) {
        seen.add(lower);
        ordered.push(repoName);
      }
    }
    return ordered;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchPortfolioData(): Promise<{
  profile: GitHubProfile;
  repos: PortfolioRepo[];
}> {
  const [rawUser, rawRepos] = await Promise.all([
    fetchJsonSafe<Record<string, any>>(siteConfig.githubApiUser),
    fetchJsonSafe<Array<Record<string, any>>>(siteConfig.githubApiRepos),
  ]);

  const profile: GitHubProfile = {
    login: rawUser?.login || siteConfig.username,
    name: rawUser?.name || siteConfig.displayName,
    bio: rawUser?.bio || null,
    avatarUrl: rawUser?.avatar_url || siteConfig.fallbackAvatarUrl,
    htmlUrl: rawUser?.html_url || siteConfig.githubUrl,
    publicRepos: typeof rawUser?.public_repos === 'number' ? rawUser.public_repos : (rawRepos?.length ?? 0),
  };

  const pinnedNames = await fetchPinnedRepoNames(profile.login);
  const pinnedOrderMap = new Map<string, number>(
    pinnedNames.map((name, idx) => [name.toLowerCase(), idx]),
  );

  const activeRepos = Array.isArray(rawRepos)
    ? rawRepos.filter((r) => r && !r.archived && !r.disabled)
    : [];

  const enriched = await Promise.all(
    activeRepos.map(async (r): Promise<PortfolioRepo> => {
      const langMap = r.languages_url
        ? await fetchJsonSafe<Record<string, number>>(String(r.languages_url), 5000)
        : null;
      const fallbackLang = typeof r.language === 'string' && r.language.trim() ? r.language.trim() : null;
      const languages = computeLanguageShares(langMap, fallbackLang);
      const primaryLanguage = languages[0]?.name || fallbackLang;
      const homepage = normalizeHomepage(r.homepage);
      const isSelfPortfolio = String(r.name || '').toLowerCase() === 'portfolio';

      const nameStr = String(r.name || '');
      const slug = getRepoThumbSlug(nameStr);
      const pinnedOrder = pinnedOrderMap.get(nameStr.toLowerCase()) ?? -1;
      const pinned = pinnedOrder >= 0;
      const preview = resolveRepoPreview(nameStr, homepage, isSelfPortfolio);

      return {
        id: Number(r.id) || 0,
        name: nameStr,
        fullName: String(r.full_name || `${siteConfig.username}/${nameStr}`),
        thumbUrl: isSelfPortfolio ? withBase('/thumbs/portfolio-japon.webp') : withBase(`/thumbs/${slug}.webp`),
        thumbSmallUrl: isSelfPortfolio ? withBase('/thumbs/portfolio-japon-sm.webp') : withBase(`/thumbs/${slug}-sm.webp`),
        thumbAuroraUrl: isSelfPortfolio ? withBase('/thumbs/portfolio.webp') : undefined,
        thumbAuroraSmallUrl: isSelfPortfolio ? withBase('/thumbs/portfolio-sm.webp') : undefined,
        description: String(r.description || '').trim(),
        htmlUrl: String(r.html_url || `${siteConfig.githubUrl}/${r.name}`),
        homepage,
        homepageHost: formatHomepageHost(homepage),
        preview,
        isSelfPortfolio,
        pinned,
        pinnedOrder,
        fork: Boolean(r.fork),
        stars: Number(r.stargazers_count) || 0,
        forksCount: Number(r.forks_count) || 0,
        primaryLanguage,
        primaryColor: getLanguageColor(primaryLanguage),
        languages,
        topics: Array.isArray(r.topics) ? r.topics.map((t: unknown) => String(t)).filter(Boolean) : [],
        pushedAt: String(r.pushed_at || r.updated_at || new Date().toISOString()),
        updatedAt: String(r.updated_at || new Date().toISOString()),
        createdAt: String(r.created_at || new Date().toISOString()),
      };
    }),
  );

  // Orden: primero los repositorios fijados (en el orden exacto del perfil), luego por último push
  enriched.sort((a, b) => {
    if (a.pinned && b.pinned) return a.pinnedOrder - b.pinnedOrder;
    if (a.pinned) return -1;
    if (b.pinned) return 1;
    return Date.parse(b.pushedAt) - Date.parse(a.pushedAt);
  });

  return { profile, repos: enriched };
}
