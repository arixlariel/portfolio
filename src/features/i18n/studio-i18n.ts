import cvData from '@/data/cv.json';

export type PortfolioLang = 'es' | 'en';

export const LANG_STORAGE_KEY = 'arixlariel-portfolio-lang';

export interface StudioDictionary {
  brandLabel: string;
  langToggleAria: string;
  langToggleTitle: string;
  cvBtn: string;
  cvBtnAria: string;
  heroGreeting: string;
  heroSubtitle: string;
  heroMeta: string;
  heroScroll: string;
  worksTag: string;
  worksHint: string;
  koBack: string;
  koProjectPrefix: string;
  koOpenWeb: string;
  koOpenRepo: string;
  koPreviewBtn: string;
  cardSelf: string;
  cardLive: string;
  cardFallbackDesc: string;
  quickiesTag: string;
  quickiesTitle: string;
  quickiesSubtitle: string;
  quickiesProfileTitle: string;
  quickiesStackTitle: string;
  quickiesLanguagesTitle: string;
  quickiesExperienceTitle: string;
  quickiesEducationTitle: string;
  quickiesDownloadCv: string;
  contactTag: string;
  contactStatementLead: string;
  contactStatementEm: string;
  contactStatementTail: string;
  contactCopyHint: string;
  contactDossierBtn: string;
  contactPdfBtn: string;
  cvDialogTitle: string;
  cvDialogDownload: string;
  cvDialogPrint: string;
  cvDialogCloseAria: string;
  previewDialogAria: string;
  previewDesktop: string;
  previewMobile: string;
  previewOpenTab: string;
  previewCloseAria: string;
  previewReloadAria: string;
  previewLoading: string;
  previewSlowHint: string;
  previewErrorTitle: string;
  previewErrorDesc: string;
  previewRetry: string;
  toastEmailCopied: string;
  toastLangSwitched: string;
  cvLocation: string;
  cvAbout: string;
  cvHighlights: readonly string[];
  cvLanguages: ReadonlyArray<{ name: string; level: string; details: string; percent: number }>;
  cvExperience: ReadonlyArray<{ period: string; title: string; institution: string }>;
  cvEducation: ReadonlyArray<{ period: string; title: string; institution: string }>;
}

export const STUDIO_I18N: Record<PortfolioLang, StudioDictionary> = {
  es: {
    brandLabel: 'ARIEL // STUDIO',
    langToggleAria: 'ES / EN — Cambiar idioma',
    langToggleTitle: 'Cambiar idioma',
    cvBtn: 'CV',
    cvBtnAria: 'Abrir dossier CV',
    heroGreeting: 'Hola, soy',
    heroSubtitle: cvData.locales.es.subtitle,
    heroMeta: 'INGENIERÍA INFORMÁTICA · UHU · GDGoC FOUNDER',
    heroScroll: 'SCROLL ↓',
    worksTag: '01 // PROYECTOS',
    worksHint: 'CLICK PARA EXPANDIR',
    koBack: '← Volver',
    koProjectPrefix: 'PROYECTO',
    koOpenWeb: 'Abrir Web ↗',
    koOpenRepo: 'Repositorio ↗',
    koPreviewBtn: 'Vista previa 1:1',
    cardSelf: 'Este sitio',
    cardLive: 'Web',
    cardFallbackDesc: 'Repositorio en desarrollo — explora el código fuente y avances directamente en GitHub.',
    quickiesTag: '02 // QUICKIES',
    quickiesTitle: 'Sobre mí, sin rodeos.',
    quickiesSubtitle: 'Todo el perfil, stack, idiomas y trayectoria condensados antes de bajar las luces.',
    quickiesProfileTitle: 'Perfil',
    quickiesStackTitle: 'Competencias & Señales',
    quickiesLanguagesTitle: 'Idiomas',
    quickiesExperienceTitle: 'Experiencia',
    quickiesEducationTitle: 'Educación y certificaciones',
    quickiesDownloadCv: 'Descargar CV PDF ↓',
    contactTag: '03 // EN SILENCIO · CONTACTO',
    contactStatementLead: 'Fuera del ruido: ',
    contactStatementEm: 'ingeniería y plataformas web open source',
    contactStatementTail: ', luthería de guitarras eléctricas y voleibol desde Huelva.',
    contactCopyHint: 'CLIC PARA COPIAR CORREO',
    contactDossierBtn: 'Dossier CV ↗',
    contactPdfBtn: 'Descargar PDF ↓',
    cvDialogTitle: 'DOSSIER // ARIEL BUSTILLO LEÓN',
    cvDialogDownload: 'PDF',
    cvDialogPrint: 'Imprimir',
    cvDialogCloseAria: 'Cerrar dossier CV',
    previewDialogAria: 'Vista previa interactiva del proyecto',
    previewDesktop: 'Desktop',
    previewMobile: 'Mobile 390px',
    previewOpenTab: 'Abrir en pestaña nueva',
    previewCloseAria: 'Cerrar vista previa',
    previewReloadAria: 'Recargar vista previa',
    previewLoading: 'Cargando vista previa interactiva…',
    previewSlowHint: 'La carga está tardando más de lo habitual.',
    previewErrorTitle: 'No se pudo cargar la vista previa interactiva',
    previewErrorDesc:
      'El sitio tardó demasiado en responder, estás sin conexión o su servidor restringe la inserción.',
    previewRetry: 'Reintentar',
    toastEmailCopied: 'Correo copiado al portapapeles',
    toastLangSwitched: 'Idioma cambiado a Español',
    cvLocation: cvData.locales.es.location,
    cvAbout: cvData.locales.es.about,
    cvHighlights: cvData.locales.es.highlights,
    cvLanguages: cvData.locales.es.languages,
    cvExperience: cvData.locales.es.experience,
    cvEducation: cvData.locales.es.education,
  },
  en: {
    brandLabel: 'ARIEL // STUDIO',
    langToggleAria: 'ES / EN — Switch language',
    langToggleTitle: 'Switch language',
    cvBtn: 'CV',
    cvBtnAria: 'Open CV dossier',
    heroGreeting: "Hi, I'm",
    heroSubtitle: cvData.locales.en.subtitle,
    heroMeta: 'COMPUTER ENGINEERING · UHU · GDGoC FOUNDER',
    heroScroll: 'SCROLL ↓',
    worksTag: '01 // PROJECTS',
    worksHint: 'CLICK TO EXPAND',
    koBack: '← Back',
    koProjectPrefix: 'PROJECT',
    koOpenWeb: 'Open Web ↗',
    koOpenRepo: 'Repository ↗',
    koPreviewBtn: 'Live Preview 1:1',
    cardSelf: 'This site',
    cardLive: 'Web',
    cardFallbackDesc: 'Repository in development — explore the source code and progress directly on GitHub.',
    quickiesTag: '02 // QUICKIES',
    quickiesTitle: 'About me, fast.',
    quickiesSubtitle: 'Profile, stack, languages, and track record condensed right before the lights go down.',
    quickiesProfileTitle: 'Profile',
    quickiesStackTitle: 'Skills & Signals',
    quickiesLanguagesTitle: 'Languages',
    quickiesExperienceTitle: 'Experience',
    quickiesEducationTitle: 'Education & Certifications',
    quickiesDownloadCv: 'Download CV PDF ↓',
    contactTag: '03 // IN SILENCE · CONTACT',
    contactStatementLead: 'Away from the noise: ',
    contactStatementEm: 'engineering and open source web platforms',
    contactStatementTail: ', electric guitar lutherie, and volleyball from Huelva.',
    contactCopyHint: 'CLICK TO COPY EMAIL',
    contactDossierBtn: 'CV Dossier ↗',
    contactPdfBtn: 'Download PDF ↓',
    cvDialogTitle: 'DOSSIER // ARIEL BUSTILLO LEÓN',
    cvDialogDownload: 'PDF',
    cvDialogPrint: 'Print',
    cvDialogCloseAria: 'Close CV dossier',
    previewDialogAria: 'Project interactive preview',
    previewDesktop: 'Desktop',
    previewMobile: 'Mobile 390px',
    previewOpenTab: 'Open in new tab',
    previewCloseAria: 'Close preview',
    previewReloadAria: 'Reload preview',
    previewLoading: 'Loading interactive preview…',
    previewSlowHint: 'Loading is taking longer than usual.',
    previewErrorTitle: 'Could not load interactive preview',
    previewErrorDesc:
      'The site took too long to respond, you are offline, or its server restricts embedding.',
    previewRetry: 'Retry',
    toastEmailCopied: 'Email copied to clipboard',
    toastLangSwitched: 'Language switched to English',
    cvLocation: cvData.locales.en.location,
    cvAbout: cvData.locales.en.about,
    cvHighlights: cvData.locales.en.highlights,
    cvLanguages: cvData.locales.en.languages,
    cvExperience: cvData.locales.en.experience,
    cvEducation: cvData.locales.en.education,
  },
};

export function getActiveLang(): PortfolioLang {
  if (typeof document === 'undefined') return 'es';
  const attr = document.documentElement.getAttribute('data-lang') || document.documentElement.lang;
  return attr === 'en' ? 'en' : 'es';
}

export function applyStudioLang(lang: PortfolioLang): void {
  const dict = STUDIO_I18N[lang] || STUDIO_I18N.es;
  document.documentElement.lang = lang;
  document.documentElement.setAttribute('data-lang', lang);

  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n') as keyof StudioDictionary | null;
    if (!key) return;
    const val = dict[key];
    if (typeof val === 'string') {
      el.textContent = val;
    }
  });

  document.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((el) => {
    const key = el.getAttribute('data-i18n-aria') as keyof StudioDictionary | null;
    if (!key) return;
    const val = dict[key];
    if (typeof val === 'string') {
      el.setAttribute('aria-label', val);
    }
  });

  document.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title') as keyof StudioDictionary | null;
    if (!key) return;
    const val = dict[key];
    if (typeof val === 'string') {
      el.setAttribute('title', val);
    }
  });

  document.querySelectorAll<HTMLElement>('[data-cv-highlight-idx]').forEach((el) => {
    const idx = Number(el.getAttribute('data-cv-highlight-idx'));
    const label = dict.cvHighlights[idx];
    const target = el.querySelector<HTMLElement>('[data-cv-highlight-label]') || el;
    if (typeof label === 'string') target.textContent = label;
  });

  document.querySelectorAll<HTMLElement>('[data-cv-lang-idx]').forEach((el) => {
    const idx = Number(el.getAttribute('data-cv-lang-idx'));
    const entry = dict.cvLanguages[idx];
    if (!entry) return;
    const nameEl = el.querySelector<HTMLElement>('[data-cv-lang-name]');
    const levelEl = el.querySelector<HTMLElement>('[data-cv-lang-level]');
    const detailsEl = el.querySelector<HTMLElement>('[data-cv-lang-details]');
    if (nameEl) nameEl.textContent = entry.name;
    if (levelEl) levelEl.textContent = entry.level;
    if (detailsEl) detailsEl.textContent = entry.details;
  });

  document.querySelectorAll<HTMLElement>('[data-cv-exp-idx]').forEach((el) => {
    const idx = Number(el.getAttribute('data-cv-exp-idx'));
    const entry = dict.cvExperience[idx];
    if (!entry) return;
    const titleEl = el.querySelector<HTMLElement>('[data-cv-item-title]');
    const instEl = el.querySelector<HTMLElement>('[data-cv-item-inst]');
    const periodEl = el.querySelector<HTMLElement>('[data-cv-item-period]');
    if (titleEl) titleEl.textContent = entry.title;
    if (instEl) instEl.textContent = entry.institution;
    if (periodEl) periodEl.textContent = entry.period;
  });

  document.querySelectorAll<HTMLElement>('[data-cv-edu-idx]').forEach((el) => {
    const idx = Number(el.getAttribute('data-cv-edu-idx'));
    const entry = dict.cvEducation[idx];
    if (!entry) return;
    const titleEl = el.querySelector<HTMLElement>('[data-cv-item-title]');
    const instEl = el.querySelector<HTMLElement>('[data-cv-item-inst]');
    const periodEl = el.querySelector<HTMLElement>('[data-cv-item-period]');
    if (titleEl) titleEl.textContent = entry.title;
    if (instEl) instEl.textContent = entry.institution;
    if (periodEl) periodEl.textContent = entry.period;
  });

  window.dispatchEvent(new CustomEvent('studio:langchange', { detail: { lang } }));
}
