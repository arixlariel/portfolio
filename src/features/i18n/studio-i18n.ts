import cvData from '@/data/cv.json';

export type PortfolioLang = 'es' | 'en';

export interface StudioDictionary {
  hudNavAria: string;
  brandLabel: string;
  langToggleAria: string;
  langToggleTitle: string;
  cvBtn: string;
  cvBtnAria: string;
  heroMeta: string;
  heroRole: string;
  worksTag: string;
  koBack: string;
  koProjectPrefix: string;
  koOpenWeb: string;
  koOpenRepo: string;
  cardFallbackDesc: string;
  goodiesTag: string;
  goodiesTitle: string;
  goodiesShuffle: string;
  goodiesPauseRibbons: string;
  goodiesPlayRibbons: string;
  goodiesProfileTitle: string;
  goodiesStackTitle: string;
  goodiesLanguagesTitle: string;
  goodiesExperienceTitle: string;
  goodiesEducationTitle: string;
  contactTag: string;
  contactStatementLead: string;
  contactStatementEm: string;
  contactStatementEmail: string;
  contactEmailAria: string;
  contactCopyHint: string;
  contactFormEmailLabel: string;
  contactFormEmailPlaceholder: string;
  contactFormEmailError: string;
  contactFormSubjectLabel: string;
  contactFormSubjectPlaceholder: string;
  contactFormShort: string;
  contactFormLong: string;
  contactFormMessageLabel: string;
  contactFormMessagePlaceholder: string;
  contactFormSubmit: string;
  contactFormSending: string;
  contactFormSuccess: string;
  contactFormError: string;
  contactFormRateLimit: string;
  contactFormMailtoFallback: string;
  contactDossierBtn: string;
  contactPdfBtn: string;
  cvDialogTitle: string;
  cvDialogDownload: string;
  cvDialogPrint: string;
  cvDialogCloseAria: string;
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
    hudNavAria: 'Navegación principal',
    brandLabel: 'arixlariel',
    langToggleAria: 'EN / ES — Cambiar idioma',
    langToggleTitle: 'Cambiar idioma',
    cvBtn: 'CV',
    cvBtnAria: 'Abrir dossier CV',
    heroMeta: 'INGENIERÍA INFORMÁTICA',
    heroRole: 'FUNDADOR GOOGLE DEVELOPER GROUP',
    worksTag: '01 // PROYECTOS',
    koBack: '← Volver',
    koProjectPrefix: 'PROYECTO',
    koOpenWeb: 'Web ↗',
    koOpenRepo: 'Repositorio ↗',
    cardFallbackDesc: 'Repositorio en desarrollo — explora el código fuente y avances directamente en GitHub.',
    goodiesTag: '02 // GOODIES',
    goodiesTitle: 'Sobre mí, sin rodeos.',
    goodiesShuffle: 'Agitar caos',
    goodiesPauseRibbons: 'Pausar cintas en movimiento',
    goodiesPlayRibbons: 'Reanudar cintas en movimiento',
    goodiesProfileTitle: 'Perfil',
    goodiesStackTitle: 'Competencias & Señales',
    goodiesLanguagesTitle: 'Idiomas',
    goodiesExperienceTitle: 'Experiencia',
    goodiesEducationTitle: 'Educación',
    contactTag: '03 // CONTACTO',
    contactStatementLead: 'Una idea,',
    contactStatementEm: 'un proyecto,',
    contactStatementEmail: 'un correo.',
    contactEmailAria: `Copiar correo ${cvData.email}`,
    contactCopyHint: 'Clic para copiar',
    contactFormEmailLabel: 'Tu correo',
    contactFormEmailPlaceholder: 'tu@email.com',
    contactFormEmailError: 'Introduce un correo electrónico válido.',
    contactFormSubjectLabel: 'Asunto',
    contactFormSubjectPlaceholder: 'Proyecto, colaboración o puesto',
    contactFormShort: 'Escribe un poco más.',
    contactFormLong: 'Escribe un poco menos.',
    contactFormMessageLabel: 'Mensaje',
    contactFormMessagePlaceholder: 'Cuéntame qué tienes en mente…',
    contactFormSubmit: 'Enviar mensaje →',
    contactFormSending: 'Enviando…',
    contactFormSuccess: 'Mensaje enviado. Te responderé pronto.',
    contactFormError: 'No se pudo enviar automáticamente. Puedes abrir tu cliente de correo con el mensaje listo.',
    contactFormRateLimit: 'Demasiados envíos recientes. Espera unos minutos o usa el correo directo.',
    contactFormMailtoFallback: 'Abrir en mi app de correo ↗',
    contactDossierBtn: 'Dossier CV ↗',
    contactPdfBtn: 'Descargar CV',
    cvDialogTitle: 'DOSSIER // ARIEL BUSTILLO LEÓN',
    cvDialogDownload: 'PDF',
    cvDialogPrint: 'Imprimir',
    cvDialogCloseAria: 'Cerrar dossier CV',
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
    hudNavAria: 'Main navigation',
    brandLabel: 'arixlariel',
    langToggleAria: 'EN / ES — Switch language',
    langToggleTitle: 'Switch language',
    cvBtn: 'CV',
    cvBtnAria: 'Open CV dossier',
    heroMeta: 'COMPUTER ENGINEERING',
    heroRole: 'GOOGLE DEVELOPER GROUP FOUNDER',
    worksTag: '01 // PROJECTS',
    koBack: '← Back',
    koProjectPrefix: 'PROJECT',
    koOpenWeb: 'Web ↗',
    koOpenRepo: 'Repository ↗',
    cardFallbackDesc: 'Repository in development — explore the source code and progress directly on GitHub.',
    goodiesTag: '02 // GOODIES',
    goodiesTitle: 'About me, fast.',
    goodiesShuffle: 'Shake chaos',
    goodiesPauseRibbons: 'Pause moving ribbons',
    goodiesPlayRibbons: 'Resume moving ribbons',
    goodiesProfileTitle: 'Profile',
    goodiesStackTitle: 'Skills & Signals',
    goodiesLanguagesTitle: 'Languages',
    goodiesExperienceTitle: 'Experience',
    goodiesEducationTitle: 'Education',
    contactTag: '03 // CONTACT',
    contactStatementLead: 'One idea,',
    contactStatementEm: 'one project,',
    contactStatementEmail: 'one email.',
    contactEmailAria: `Copy email ${cvData.email}`,
    contactCopyHint: 'Click to copy',
    contactFormEmailLabel: 'Your email',
    contactFormEmailPlaceholder: 'you@email.com',
    contactFormEmailError: 'Enter a valid email address.',
    contactFormSubjectLabel: 'Subject',
    contactFormSubjectPlaceholder: 'Project, collaboration, or role',
    contactFormShort: 'Write a little more.',
    contactFormLong: 'Write a little less.',
    contactFormMessageLabel: 'Message',
    contactFormMessagePlaceholder: 'Tell me what you have in mind…',
    contactFormSubmit: 'Send message →',
    contactFormSending: 'Sending…',
    contactFormSuccess: 'Message sent. I will get back to you soon.',
    contactFormError: 'Could not send automatically. You can open your email app with the message pre-filled.',
    contactFormRateLimit: 'Too many recent messages. Wait a few minutes or use direct email.',
    contactFormMailtoFallback: 'Open in email app ↗',
    contactDossierBtn: 'CV Dossier ↗',
    contactPdfBtn: 'Download CV',
    cvDialogTitle: 'DOSSIER // ARIEL BUSTILLO LEÓN',
    cvDialogDownload: 'PDF',
    cvDialogPrint: 'Print',
    cvDialogCloseAria: 'Close CV dossier',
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
  if (typeof document === 'undefined') return 'en';
  const attr = document.documentElement.getAttribute('data-lang') || document.documentElement.lang;
  return attr === 'es' ? 'es' : 'en';
}

export function pageLanguage(path: string): PortfolioLang {
  return /\/es\/?$/.test(path) ? 'es' : 'en';
}
