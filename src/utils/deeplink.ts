import type { PortfolioLang } from '@/config/i18n';
import { SELECTABLE_THEMES, type ThemeId } from '@/config/themes';

export interface PortfolioDeeplinkState {
  lang?: PortfolioLang;
  theme?: ThemeId;
  query?: string;
}

const SELECTABLE_THEME_IDS = new Set<string>(SELECTABLE_THEMES.map((t) => t.id));

export function parseDeeplinkParams(search?: string): PortfolioDeeplinkState {
  const rawSearch = search ?? (typeof window !== 'undefined' ? window.location.search : '');
  const params = new URLSearchParams(rawSearch);
  const state: PortfolioDeeplinkState = {};

  const lang = params.get('lang');
  if (lang === 'es' || lang === 'en') {
    state.lang = lang;
  }

  const theme = params.get('theme');
  if (theme && SELECTABLE_THEME_IDS.has(theme)) {
    state.theme = theme as ThemeId;
  }

  const query = params.get('q');
  if (query && query.trim()) {
    state.query = query.trim();
  }

  return state;
}

export function buildDeeplinkUrl(
  baseHref: string,
  options: {
    lang: PortfolioLang;
    theme?: ThemeId;
    query?: string;
    hash?: string;
  },
): string {
  const url = new URL(baseHref);
  url.searchParams.set('lang', options.lang);
  if (options.theme && SELECTABLE_THEME_IDS.has(options.theme)) {
    url.searchParams.set('theme', options.theme);
  }
  if (options.query && options.query.trim()) {
    url.searchParams.set('q', options.query.trim());
  }
  if (options.hash) {
    url.hash = options.hash.startsWith('#') ? options.hash : `#${options.hash}`;
  }
  return url.toString();
}

export function syncDeeplinkLangInUrl(lang: PortfolioLang): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  const url = new URL(window.location.href);
  url.searchParams.set('lang', lang);
  window.history.replaceState(null, '', url.toString());
}
