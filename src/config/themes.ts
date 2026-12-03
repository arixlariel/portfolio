export type ThemeId = 'aurora' | 'cyberpunk' | 'voynich' | 'antiguo' | 'japon' | 'mixteca';

export interface PortfolioTheme {
  id: ThemeId;
  label: string;
  subtitle: string;
  selectable: boolean;
  themeColor: string;
  swatches: [string, string, string];
  iconSvg: string;
}

export const THEME_STORAGE_KEY = 'arixlariel-portfolio-style';
export const DEFAULT_THEME_ID: ThemeId = 'aurora';

export const PORTFOLIO_THEMES: readonly PortfolioTheme[] = [
  {
    id: 'aurora',
    label: 'Aurora',
    subtitle: 'Espacio & Boreal',
    selectable: true,
    themeColor: '#03050C',
    swatches: ['#10B981', '#22D3EE', '#A855F7'],
    iconSvg:
      '<path d="M2.5 16.5C6.2 11 9.8 18.5 14 11.2c2.4-4.2 5.2-1.8 7.5-4.7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M2.5 20c4.2-4.4 8.2 1.6 12.4-4.1 2.4-3.2 4.6-1.4 6.6-3.4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity=".65"/><path d="M7.5 4.2l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6.6-1.6zM17.5 2.5l.45 1.15L19.1 4.1l-1.15.45-.45 1.15-.45-1.15-1.15-.45 1.15-.45.45-1.15z" fill="currentColor"/>',
  },
  {
    id: 'cyberpunk',
    label: 'Cyberpunk',
    subtitle: 'Night City',
    selectable: true,
    themeColor: '#07050A',
    swatches: ['#FCEE0A', '#FF003C', '#00F0FF'],
    iconSvg:
      '<path d="M4 3.5h11.5L20 8v12.5H8.5L4 16V3.5z" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M13 7l-3.2 5h3.4L10.5 17" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 9h2M2 13h2M20 11h2M20 15h2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
  },
  {
    id: 'voynich',
    label: 'Voynich',
    subtitle: 'Códice Arcano',
    selectable: false,
    themeColor: '#100C09',
    swatches: ['#D4AF37', '#3E9E89', '#B83B4A'],
    iconSvg:
      '<circle cx="12" cy="12" r="8.8" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.2 2"/><path d="M12 4.8l1.9 5.3 5.3 1.9-5.3 1.9-1.9 5.3-1.9-5.3-5.3-1.9 5.3-1.9L12 4.8z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/>',
  },
  {
    id: 'antiguo',
    label: 'Antiguo',
    subtitle: 'Egipto & Creta',
    selectable: false,
    themeColor: '#071222',
    swatches: ['#E8B949', '#2EC4B6', '#D14936'],
    iconSvg:
      '<path d="M2.5 11.5C5.2 7.2 8.5 5.5 12 5.5s6.8 1.7 9.5 6c-2.7 4.3-6 6-9.5 6s-6.8-1.7-9.5-6z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="11.5" r="2.6" fill="currentColor"/><path d="M12 17.5v3.8M9.5 19.5c0 1.4 1.1 2.2 2.5 2.2M14.5 17.2l2.6 2.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  },
  {
    id: 'japon',
    label: 'Japón',
    subtitle: 'Fuji & Sakura',
    selectable: true,
    themeColor: '#0C0A0E',
    swatches: ['#E03C31', '#F6B8C6', '#DDA448'],
    iconSvg:
      '<path d="M3 6.5c5.5 1.4 12.5 1.4 18 0" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5 10.5h14M7.5 6.8v14.2M16.5 6.8v14.2M12 6.8v3.7" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>',
  },
  {
    id: 'mixteca',
    label: 'Mixteca',
    subtitle: 'Bronze & Sol',
    selectable: false,
    themeColor: '#06100D',
    swatches: ['#00C896', '#F59E0B', '#E04646'],
    iconSvg:
      '<path d="M3.5 19.5h17v-3h-3v-4h-3v-4h-5v4h-3v4h-3v3z" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"/><circle cx="12" cy="5" r="2" fill="currentColor"/>',
  },
] as const;

export const SELECTABLE_THEMES: readonly PortfolioTheme[] = PORTFOLIO_THEMES.filter((t) => t.selectable);
