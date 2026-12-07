import { cvConfig } from '@/config/cv';
import cvData from '@/data/cv.json';
import type { ThemeId } from '@/config/themes';

export type PortfolioLang = 'es' | 'en';

export const LANG_STORAGE_KEY = 'arixlariel-portfolio-lang';
export const SECRET_THEMES_STORAGE_KEY = 'arixlariel-secret-themes';

export interface I18nCvEntry {
  period: string;
  title: string;
  institution: string;
}

export interface I18nLanguageEntry {
  name: string;
  level: string;
  details: string;
}

export interface I18nDictionary {
  heroGreeting: string;
  defaultBio: string;
  btnAbout: string;
  btnCv: string;
  btnCvAria: string;
  statRepos: string;
  statWebs: string;
  statLangs: string;
  searchPlaceholder: string;
  searchAria: string;
  openPaletteTitle: string;
  emptyTitle: string;
  emptyReset: string;
  tagProjects: string;
  tagProfile: string;
  cvHeading: string;
  cardSelf: string;
  cardLive: string;
  cardWebBtn: string;
  cardRepoBtn: string;
  cardPreviewAria: string;
  cardPreviewTitle: string;
  previewDialogAria: string;
  previewDesktop: string;
  previewMobile: string;
  previewOpenTab: string;
  previewCloseAria: string;
  previewReloadAria: string;
  previewExpandAria: string;
  previewCollapseAria: string;
  previewLoading: string;
  previewSlowHint: string;
  previewErrorTitle: string;
  previewErrorDesc: string;
  previewRetry: string;
  previewLiveBadge: string;
  cardFallbackDesc: string;
  cardForkTitle: string;
  cardForksCountTitle: string;
  cardStarsTitle: string;
  cvCardProfile: string;
  cvCardLanguages: string;
  cvCardExperience: string;
  cvCardEducation: string;
  cvLocation: string;
  cvAbout: string;
  cvHighlights: readonly string[];
  cvLanguages: readonly I18nLanguageEntry[];
  cvExperience: readonly I18nCvEntry[];
  cvEducation: readonly I18nCvEntry[];
  styleTriggerPrefix: string;
  styleTriggerTitle: string;
  langToggleTitle: string;
  langToggleAria: string;
  qrBtnTitle: string;
  qrBtnAria: string;
  qrDialogAria: string;
  qrCopyLink: string;
  qrCloseAria: string;
  themes: Record<ThemeId, { label: string; subtitle: string }>;
  paletteAriaLabel: string;
  palettePlaceholder: string;
  paletteEmpty: string;
  paletteEmptyHint: string;
  paletteClearSearch: string;
  paletteGroupActions: string;
  paletteGroupSecret: string;
  paletteGroupProjects: string;
  paletteCopyEmail: string;
  paletteDownloadCv: string;
  paletteGoAbout: string;
  paletteToggleLang: string;
  paletteToggleLangHint: string;
  paletteOpenGithub: string;
  paletteOpenLinkedin: string;
  paletteTelemetry: string;
  palettePreviewPrefix: string;
  telemetryDialogAria: string;
  telemetryTitle: string;
  telemetryCloseAria: string;
  telemetryLcp: string;
  telemetryCls: string;
  telemetryInp: string;
  telemetryFcp: string;
  telemetryFps: string;
  telemetryEnv: string;
  paletteUnlockSecret: string;
  paletteUnlockSecretHint: string;
  paletteFooterNav: string;
  paletteFooterSelect: string;
  paletteFooterClose: string;
  toastEmailCopied: string;
  toastUrlCopied: string;
  toastSecretUnlocked: string;
  toastLangSwitched: string;
}

export const I18N_COPY: Record<PortfolioLang, I18nDictionary> = {
  es: {
    heroGreeting: 'Hola, soy ',
    defaultBio: 'Ingeniería y plataformas web open source',
    btnAbout: 'Sobre mí',
    btnCv: 'CV',
    btnCvAria: 'Descargar CV en PDF',
    statRepos: 'Proyectos',
    statWebs: 'Webs',
    statLangs: 'Lenguajes',
    searchPlaceholder: 'Buscar proyecto',
    searchAria: 'Buscar proyecto',
    openPaletteTitle: 'Abrir paleta de comandos',
    emptyTitle: 'Ningún repositorio coincide con esa búsqueda',
    emptyReset: 'Mostrar todos',
    tagProjects: '01 // PROYECTOS',
    tagProfile: '02 // PERFIL',
    cvHeading: 'Sobre mí',
    cardSelf: 'Este sitio',
    cardLive: 'Web',
    cardWebBtn: 'Web',
    cardRepoBtn: 'Repositorio',
    cardPreviewAria: 'Vista previa interactiva',
    cardPreviewTitle: 'Abrir vista previa interactiva',
    previewDialogAria: 'Vista previa interactiva del proyecto',
    previewDesktop: 'Desktop',
    previewMobile: 'Mobile 390px',
    previewOpenTab: 'Abrir en pestaña nueva',
    previewCloseAria: 'Cerrar vista previa',
    previewReloadAria: 'Recargar vista previa',
    previewExpandAria: 'Expandir vista previa',
    previewCollapseAria: 'Restaurar tamaño',
    previewLoading: 'Cargando vista previa interactiva…',
    previewSlowHint: 'La carga está tardando más de lo habitual.',
    previewErrorTitle: 'No se pudo cargar la vista previa interactiva',
    previewErrorDesc: 'El sitio tardó demasiado en responder, estás sin conexión o su servidor restringe la inserción.',
    previewRetry: 'Reintentar',
    previewLiveBadge: 'En vivo',
    cardFallbackDesc: 'Repositorio en desarrollo — explora el código fuente y avances directamente en GitHub.',
    cardForkTitle: 'Este repositorio es un fork de otro proyecto',
    cardForksCountTitle: 'Veces que han forkeado este repositorio',
    cardStarsTitle: 'Estrellas en GitHub',
    cvCardProfile: 'Perfil',
    cvCardLanguages: 'Idiomas',
    cvCardExperience: 'Experiencia',
    cvCardEducation: 'Educación y certificaciones',
    cvLocation: cvConfig.location,
    cvAbout: cvConfig.about,
    cvHighlights: cvConfig.highlights,
    cvLanguages: cvConfig.languages.map(({ name, level, details }) => ({ name, level, details })),
    cvExperience: cvConfig.experience,
    cvEducation: cvConfig.education,
    styleTriggerPrefix: 'Estilo visual: ',
    styleTriggerTitle: 'Cambiar estilo visual',
    langToggleTitle: 'Cambiar idioma',
    langToggleAria: 'ES / EN — Cambiar idioma',
    qrBtnTitle: 'Mostrar código QR de la web',
    qrBtnAria: 'Mostrar código QR de la web',
    qrDialogAria: 'Código QR de la web',
    qrCopyLink: 'Copiar enlace',
    qrCloseAria: 'Cerrar código QR',
    themes: {
      aurora: { label: 'Aurora', subtitle: 'Espacio & Boreal' },
      cyberpunk: { label: 'Cyberpunk', subtitle: 'Night City' },
      japon: { label: 'Japón', subtitle: 'Fuji & Sakura' },
      voynich: { label: 'Voynich', subtitle: 'Códice Arcano' },
      antiguo: { label: 'Antiguo', subtitle: 'Egipto & Creta' },
      mixteca: { label: 'Mixteca', subtitle: 'Bronze & Sol' },
    },
    paletteAriaLabel: 'Paleta de comandos',
    palettePlaceholder: 'Buscar proyecto',
    paletteEmpty: 'Sin resultados para esa búsqueda',
    paletteEmptyHint: 'Prueba con un proyecto o una acción rápida',
    paletteClearSearch: 'Limpiar búsqueda',
    paletteGroupActions: 'Acciones rápidas',
    paletteGroupSecret: 'Estilos secretos',
    paletteGroupProjects: 'Proyectos',
    paletteCopyEmail: 'Copiar correo',
    paletteDownloadCv: 'Descargar CV',
    paletteGoAbout: 'Ir a Sobre mí',
    paletteToggleLang: 'Cambiar a inglés',
    paletteToggleLangHint: 'ES → EN',
    paletteOpenGithub: 'GitHub',
    paletteOpenLinkedin: 'LinkedIn',
    paletteTelemetry: 'Performance HUD',
    palettePreviewPrefix: 'Preview: ',
    telemetryDialogAria: 'Performance HUD',
    telemetryTitle: 'Performance HUD',
    telemetryCloseAria: 'Cerrar telemetría',
    telemetryLcp: 'LCP',
    telemetryCls: 'CLS',
    telemetryInp: 'INP',
    telemetryFcp: 'FCP',
    telemetryFps: 'FPS',
    telemetryEnv: 'Tema / Idioma',
    paletteUnlockSecret: 'Desbloquear estilos secretos',
    paletteUnlockSecretHint: 'Voynich · Antiguo · Mixteca',
    paletteFooterNav: 'Navegar',
    paletteFooterSelect: 'Ejecutar',
    paletteFooterClose: 'Cerrar',
    toastEmailCopied: 'Correo copiado al portapapeles',
    toastUrlCopied: 'Enlace copiado al portapapeles',
    toastSecretUnlocked: 'Estilos secretos desbloqueados',
    toastLangSwitched: 'Idioma cambiado a Español',
  },
  en: {
    heroGreeting: "Hi, I'm ",
    defaultBio: 'Engineering and open source web platforms',
    btnAbout: 'About me',
    btnCv: 'CV',
    btnCvAria: 'Download CV as PDF',
    statRepos: 'Projects',
    statWebs: 'Webs',
    statLangs: 'Languages',
    searchPlaceholder: 'Search project',
    searchAria: 'Search project',
    openPaletteTitle: 'Open command palette',
    emptyTitle: 'No repositories match that search',
    emptyReset: 'Show all',
    tagProjects: '01 // PROJECTS',
    tagProfile: '02 // PROFILE',
    cvHeading: 'About me',
    cardSelf: 'This site',
    cardLive: 'Web',
    cardWebBtn: 'Web',
    cardRepoBtn: 'Repository',
    cardPreviewAria: 'Interactive preview',
    cardPreviewTitle: 'Open interactive preview',
    previewDialogAria: 'Project interactive preview',
    previewDesktop: 'Desktop',
    previewMobile: 'Mobile 390px',
    previewOpenTab: 'Open in new tab',
    previewCloseAria: 'Close preview',
    previewReloadAria: 'Reload preview',
    previewExpandAria: 'Expand preview',
    previewCollapseAria: 'Restore size',
    previewLoading: 'Loading interactive preview…',
    previewSlowHint: 'Loading is taking longer than usual.',
    previewErrorTitle: 'Could not load interactive preview',
    previewErrorDesc: 'The site took too long to respond, you are offline, or its server restricts embedding.',
    previewRetry: 'Retry',
    previewLiveBadge: 'Live',
    cardFallbackDesc: 'Repository in development — explore the source code and progress directly on GitHub.',
    cardForkTitle: 'This repository is a fork of another project',
    cardForksCountTitle: 'Times this repository has been forked',
    cardStarsTitle: 'GitHub stars',
    cvCardProfile: 'Profile',
    cvCardLanguages: 'Languages',
    cvCardExperience: 'Experience',
    cvCardEducation: 'Education & Certifications',
    cvLocation: cvData.locales.en.location,
    cvAbout: cvData.locales.en.about,
    cvHighlights: cvData.locales.en.highlights,
    cvLanguages: cvData.locales.en.languages.map(({ name, level, details }) => ({ name, level, details })),
    cvExperience: cvData.locales.en.experience,
    cvEducation: cvData.locales.en.education,
    styleTriggerPrefix: 'Visual style: ',
    styleTriggerTitle: 'Switch visual style',
    langToggleTitle: 'Switch language',
    langToggleAria: 'ES / EN — Switch language',
    qrBtnTitle: 'Show website QR code',
    qrBtnAria: 'Show website QR code',
    qrDialogAria: 'Website QR code',
    qrCopyLink: 'Copy link',
    qrCloseAria: 'Close QR code',
    themes: {
      aurora: { label: 'Aurora', subtitle: 'Space & Borealis' },
      cyberpunk: { label: 'Cyberpunk', subtitle: 'Night City' },
      japon: { label: 'Japan', subtitle: 'Fuji & Sakura' },
      voynich: { label: 'Voynich', subtitle: 'Arcane Codex' },
      antiguo: { label: 'Ancient', subtitle: 'Egypt & Crete' },
      mixteca: { label: 'Mixtec', subtitle: 'Bronze & Sun' },
    },
    paletteAriaLabel: 'Command palette',
    palettePlaceholder: 'Search project',
    paletteEmpty: 'No results for that search',
    paletteEmptyHint: 'Try a project or quick action',
    paletteClearSearch: 'Clear search',
    paletteGroupActions: 'Quick actions',
    paletteGroupSecret: 'Secret styles',
    paletteGroupProjects: 'Projects',
    paletteCopyEmail: 'Copy email',
    paletteDownloadCv: 'Download CV',
    paletteGoAbout: 'Go to About me',
    paletteToggleLang: 'Switch to Spanish',
    paletteToggleLangHint: 'EN → ES',
    paletteOpenGithub: 'GitHub',
    paletteOpenLinkedin: 'LinkedIn',
    paletteTelemetry: 'Performance HUD',
    palettePreviewPrefix: 'Preview: ',
    telemetryDialogAria: 'Performance HUD',
    telemetryTitle: 'Performance HUD',
    telemetryCloseAria: 'Close telemetry',
    telemetryLcp: 'LCP',
    telemetryCls: 'CLS',
    telemetryInp: 'INP',
    telemetryFcp: 'FCP',
    telemetryFps: 'FPS',
    telemetryEnv: 'Theme / Language',
    paletteUnlockSecret: 'Unlock secret styles',
    paletteUnlockSecretHint: 'Voynich · Ancient · Mixtec',
    paletteFooterNav: 'Navigate',
    paletteFooterSelect: 'Run',
    paletteFooterClose: 'Close',
    toastEmailCopied: 'Email copied to clipboard',
    toastUrlCopied: 'Link copied to clipboard',
    toastSecretUnlocked: 'Secret styles unlocked',
    toastLangSwitched: 'Language switched to English',
  },
};

export function formatPushElapsed(iso: string, lang: PortfolioLang = 'es'): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return lang === 'en' ? 'PUSH RECENT' : 'PUSH RECIENTE';
  const totalMins = Math.max(1, Math.floor((Date.now() - ts) / 60000));
  if (totalMins < 60) {
    return lang === 'en' ? `PUSH ${totalMins} MIN AGO` : `PUSH HACE ${totalMins} MIN`;
  }
  const totalHours = Math.floor(totalMins / 60);
  if (totalHours < 24) {
    return lang === 'en' ? `PUSH ${totalHours} H AGO` : `PUSH HACE ${totalHours} H`;
  }
  const totalDays = Math.floor(totalHours / 24);
  if (lang === 'en') {
    return `PUSH ${totalDays} ${totalDays === 1 ? 'DAY' : 'DAYS'} AGO`;
  }
  return `PUSH HACE ${totalDays} ${totalDays === 1 ? 'DÍA' : 'DÍAS'}`;
}
