const rawSite = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
  import.meta.env.SITE ||
  'https://arixlariel.vercel.app'
).replace(/\/+$/, '');
const rawBase = process.env.BASE_PATH || import.meta.env.BASE_URL || '/';
const normalizedBase =
  !rawBase || rawBase === '/'
    ? ''
    : `/${rawBase.replace(/^\/+|\/+$/, '')}`;

export const siteConfig = {
  githubUserId: 252066933,
  username: 'arixlariel',
  displayName: 'Ariel Bustillo León',
  title: 'Ariel Bustillo León | Interactive Portfolio',
  defaultBio: 'Ingeniería y plataformas web open source',
  description:
    'Portafolio interactivo de ingeniería y plataformas web open source de Ariel Bustillo León.',
  siteUrl: rawSite,
  basePath: normalizedBase,
  githubUrl: 'https://github.com/arixlariel',
  linkedinUrl: 'https://www.linkedin.com/in/ariel-bustillo-leon',
  githubApiUser: 'https://api.github.com/user/252066933',
  githubApiRepos: 'https://api.github.com/user/252066933/repos?per_page=100&sort=created&direction=desc',
  fallbackAvatarUrl: 'https://avatars.githubusercontent.com/u/252066933?v=4',
};

export function withBase(path = '/'): string {
  const clean = !path || path === '/' ? '/' : path.startsWith('/') ? path : `/${path}`;
  return `${siteConfig.basePath}${clean}`;
}

export function getFullUrl(path = '/'): string {
  return `${siteConfig.siteUrl}${withBase(path)}`;
}

export const LANGUAGE_COLORS: Record<string, string> = {
  Astro: '#FF5D01',
  TypeScript: '#3178C6',
  JavaScript: '#F7DF1E',
  Python: '#3572A5',
  HTML: '#E34C26',
  CSS: '#663399',
  SCSS: '#C6538C',
  Shell: '#89E051',
  Batchfile: '#C1F12E',
  Rust: '#DEA584',
  Go: '#00ADD8',
  C: '#555555',
  'C++': '#F34B7D',
  'C#': '#178600',
  Java: '#B07219',
  Kotlin: '#A97BFF',
  Swift: '#F05138',
  PHP: '#4F5D95',
  Ruby: '#701516',
  Vue: '#41B883',
  Svelte: '#FF3E00',
  VHDL: '#ADB2CB',
  Dockerfile: '#384D54',
  Makefile: '#427819',
};

export function getLanguageColor(lang?: string | null): string {
  if (!lang) return '#6366F1';
  return LANGUAGE_COLORS[lang] || '#8B5CF6';
}

export function normalizeLanguageKey(lang: string): string {
  const lower = String(lang || '').trim().toLowerCase();
  if (lower === 'assembly' || lower === 'asm') return 'asm';
  return lower;
}
