import { cvConfig } from '@/config/cv';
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
  qrBtnTitle: string;
  qrBtnAria: string;
  qrDialogAria: string;
  qrSubtitle: string;
  qrCopyLink: string;
  qrCloseAria: string;
  themes: Record<ThemeId, { label: string; subtitle: string }>;
  paletteAriaLabel: string;
  palettePlaceholder: string;
  paletteEmpty: string;
  paletteEmptyHint: string;
  paletteClearSearch: string;
  paletteGroupNav: string;
  paletteGroupActions: string;
  paletteGroupThemes: string;
  paletteGroupSecret: string;
  paletteGroupProjects: string;
  paletteCopyEmail: string;
  paletteCopyEmailHint: string;
  paletteSendEmail: string;
  paletteSendEmailHint: string;
  paletteDownloadCv: string;
  paletteGoProjects: string;
  paletteGoProjectsHint: string;
  paletteGoAbout: string;
  paletteGoAboutHint: string;
  paletteToggleLang: string;
  paletteToggleLangHint: string;
  paletteOpenGithub: string;
  paletteOpenGithubHint: string;
  paletteOpenLinkedin: string;
  paletteOpenLinkedinHint: string;
  paletteUnlockSecret: string;
  paletteUnlockSecretHint: string;
  paletteEnterLabel: string;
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
    defaultBio: 'Ingeniería, plataformas web y herramientas de código abierto',
    btnAbout: 'Sobre mí',
    btnCv: 'Descargar CV',
    btnCvAria: 'Descargar CV en PDF',
    statRepos: 'Repositorios',
    statWebs: 'Webs',
    statLangs: 'Lenguajes',
    searchPlaceholder: 'Buscar repositorio',
    searchAria: 'Buscar repositorio',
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
    cardFallbackDesc: 'Repositorio en desarrollo — explora el código fuente y avances directamente en GitHub.',
    cardForkTitle: 'Este repositorio es un fork de otro proyecto',
    cardForksCountTitle: 'Veces que han forkeado este repositorio',
    cardStarsTitle: 'Estrellas en GitHub',
    cvCardProfile: 'Perfil',
    cvCardLanguages: 'Idiomas',
    cvCardExperience: 'Experiencia y proyectos',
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
    qrBtnTitle: 'Mostrar código QR de la web',
    qrBtnAria: 'Mostrar código QR de la web',
    qrDialogAria: 'Código QR de la web',
    qrSubtitle: 'Escanea para abrir la web',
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
    paletteGroupNav: 'Navegación',
    paletteGroupActions: 'Acciones rápidas',
    paletteGroupThemes: 'Estilos visuales',
    paletteGroupSecret: 'Estilos secretos',
    paletteGroupProjects: 'Proyectos',
    paletteCopyEmail: 'Copiar correo',
    paletteCopyEmailHint: cvConfig.email,
    paletteSendEmail: 'Enviar correo',
    paletteSendEmailHint: 'mailto ↗',
    paletteDownloadCv: 'Descargar CV',
    paletteGoProjects: 'Ir a Proyectos',
    paletteGoProjectsHint: '01 // PROYECTOS',
    paletteGoAbout: 'Ir a Sobre mí',
    paletteGoAboutHint: '02 // PERFIL',
    paletteToggleLang: 'Cambiar a inglés',
    paletteToggleLangHint: 'ES → EN',
    paletteOpenGithub: 'GitHub',
    paletteOpenGithubHint: '@arixlariel ↗',
    paletteOpenLinkedin: 'LinkedIn',
    paletteOpenLinkedinHint: 'Perfil ↗',
    paletteUnlockSecret: 'Desbloquear estilos secretos',
    paletteUnlockSecretHint: 'Voynich · Antiguo · Mixteca',
    paletteEnterLabel: 'Intro',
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
    defaultBio: 'Engineering, web platforms, and open-source tools',
    btnAbout: 'About me',
    btnCv: 'Download CV',
    btnCvAria: 'Download CV as PDF',
    statRepos: 'Repositories',
    statWebs: 'Webs',
    statLangs: 'Languages',
    searchPlaceholder: 'Search repositories',
    searchAria: 'Search repositories',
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
    cardFallbackDesc: 'Repository in development — explore the source code and progress directly on GitHub.',
    cardForkTitle: 'This repository is a fork of another project',
    cardForksCountTitle: 'Times this repository has been forked',
    cardStarsTitle: 'GitHub stars',
    cvCardProfile: 'Profile',
    cvCardLanguages: 'Languages',
    cvCardExperience: 'Experience & Projects',
    cvCardEducation: 'Education & Certifications',
    cvLocation: 'Jerez de la Frontera / Huelva, Spain',
    cvAbout:
      "Hey! I'm a 2nd-year Computer Engineering student at the University of Huelva, and I'm actively looking for job opportunities. I continuously expand my technical skills while balancing volleyball, music, and all kinds of initiatives I'm part of. For any proposal or inquiry, my email is right above",
    cvHighlights: [
      'C',
      'C++',
      'ASM',
      'VHDL',
      'AI',
      'Microsoft Project',
      'AutoCAD',
      'Languages',
      "Driver's License B",
      'Own Car',
      'People Person',
      'Athlete',
      'Full Availability',
      'Immediate Start',
    ],
    cvLanguages: [
      { name: 'Spanish', level: 'Native', details: 'Mother language' },
      { name: 'English', level: 'C1 APTIS', details: 'Top score · Cambridge C2 exam in January 2027' },
      { name: 'French', level: 'B1', details: 'Currently studying at university' },
    ],
    cvExperience: [
      {
        period: '2026 – Present',
        title: 'Founder & Organizer, Full-Stack Web Developer',
        institution: 'Google Developer Group on Campus University of Huelva',
      },
      {
        period: '2025',
        title: 'Electric Guitar Design, Manufacturing & Lutherie',
        institution: 'Personal project',
      },
      {
        period: '2024 – 2026',
        title: 'Photo & Video Editing, Spanish ↔ English Translation',
        institution: 'YouTube content creator',
      },
      {
        period: '2021 – 2027',
        title: 'Gaming PC Design, Assembly & Maintenance',
        institution: 'Freelance technician',
      },
      {
        period: '2021 – 2024',
        title: 'Volunteer',
        institution: 'Club Voleibol Jerez',
      },
    ],
    cvEducation: [
      {
        period: '2026 – Present',
        title: 'Degree in Computer Engineering',
        institution: 'University of Huelva',
      },
      {
        period: '2026',
        title: 'Certification in AI & Prompt Engineering',
        institution: 'Founderz, Microsoft',
      },
      {
        period: '2025',
        title: 'Degree in Electrical Engineering',
        institution: 'University of Córdoba',
      },
      {
        period: '2025',
        title: 'Certification in Circular Economy',
        institution: 'Junta de Andalucía, Ecoembes',
      },
      {
        period: '2024',
        title: 'High School Diploma in Physics, Chemistry & Technology',
        institution: 'IES La Granja',
      },
    ],
    styleTriggerPrefix: 'Visual style: ',
    styleTriggerTitle: 'Switch visual style',
    langToggleTitle: 'Switch language',
    qrBtnTitle: 'Show website QR code',
    qrBtnAria: 'Show website QR code',
    qrDialogAria: 'Website QR code',
    qrSubtitle: 'Scan to open the website',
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
    paletteGroupNav: 'Navigation',
    paletteGroupActions: 'Quick actions',
    paletteGroupThemes: 'Visual styles',
    paletteGroupSecret: 'Secret styles',
    paletteGroupProjects: 'Projects',
    paletteCopyEmail: 'Copy email',
    paletteCopyEmailHint: cvConfig.email,
    paletteSendEmail: 'Send email',
    paletteSendEmailHint: 'mailto ↗',
    paletteDownloadCv: 'Download CV',
    paletteGoProjects: 'Go to Projects',
    paletteGoProjectsHint: '01 // PROJECTS',
    paletteGoAbout: 'Go to About me',
    paletteGoAboutHint: '02 // PROFILE',
    paletteToggleLang: 'Switch to Spanish',
    paletteToggleLangHint: 'EN → ES',
    paletteOpenGithub: 'GitHub',
    paletteOpenGithubHint: '@arixlariel ↗',
    paletteOpenLinkedin: 'LinkedIn',
    paletteOpenLinkedinHint: 'Profile ↗',
    paletteUnlockSecret: 'Unlock secret styles',
    paletteUnlockSecretHint: 'Voynich · Ancient · Mixtec',
    paletteEnterLabel: 'Enter',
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
