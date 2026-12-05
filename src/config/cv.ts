export interface CvTimelineItem {
  period: string;
  title: string;
  institution: string;
}

export interface CvLanguageItem {
  name: string;
  level: string;
  details: string;
  percent: number;
}

export const CV_PROGRAMMING_LANGUAGES = ['C', 'C++', 'ASM', 'VHDL'] as const;

export const cvConfig = {
  fullName: 'Ariel Bustillo León',
  degreeTitle: 'Ingeniería Informática',
  location: 'Jerez de la Frontera / Huelva, España',
  email: 'arielbustilloleon@gmail.com',
  pdfDownloadFilename: 'Ariel_Bustillo_Leon_CV.pdf',
  about:
    'Buenas! Soy un estudiante de 2º curso de Ingeniería Informática en la Universidad de Huelva, y estoy buscando activamente oportunidades de empleo. Amplío continuamente mis habilidades técnicas mientras compagino el voleibol, la música y todo tipo de iniciativas de las que formo parte. Para cualquier propuesta o consulta, mi correo se encuentra justo arriba.',
  highlights: [
    'C',
    'C++',
    'ASM',
    'VHDL',
    'IA',
    'Microsoft Project',
    'AutoCAD',
    'Idiomas',
    'Permiso B',
    'Coche propio',
    'Don de gentes',
    'Deportista',
    'Disponibilidad completa',
    'Incorporación inmediata',
  ],
  education: [
    {
      period: '2026 – Presente',
      title: 'Grado en Ingeniería Informática',
      institution: 'Universidad de Huelva',
    },
    {
      period: '2026',
      title: 'Certificación en IA & Prompt Engineering',
      institution: 'Founderz, Microsoft',
    },
    {
      period: '2025',
      title: 'Grado en Ingeniería Eléctrica',
      institution: 'Universidad de Córdoba',
    },
    {
      period: '2025',
      title: 'Certificación en Economía Circular',
      institution: 'Junta de Andalucía, Ecoembes',
    },
    {
      period: '2024',
      title: 'Bachillerato de Física, Química y Tecnología',
      institution: 'IES La Granja',
    },
  ] as CvTimelineItem[],
  experience: [
    {
      period: '2026 – Presente',
      title: 'Fundador y Organizador, Desarrollador Web Full-Stack',
      institution: 'Google Developer Group on Campus Universidad de Huelva',
    },
    {
      period: '2025',
      title: 'Diseño, Fabricación y Luthería de Guitarras Eléctricas',
      institution: 'Proyecto personal',
    },
    {
      period: '2024 – 2026',
      title: 'Edición de Foto y Vídeo, Traducción Español ↔ Inglés',
      institution: 'Creador de contenido en YouTube',
    },
    {
      period: '2021 – 2027',
      title: 'Diseño, Montaje y Mantenimiento de PCs Gaming',
      institution: 'Técnico freelance',
    },
    {
      period: '2021 – 2024',
      title: 'Voluntario',
      institution: 'Club Voleibol Jerez',
    },
  ] as CvTimelineItem[],
  languages: [
    {
      name: 'Español',
      level: 'Nativo',
      details: 'Lengua materna',
      percent: 100,
    },
    {
      name: 'Inglés',
      level: 'C1 APTIS',
      details: 'Máxima puntuación · Examen C2 Cambridge en Enero 2027',
      percent: 90,
    },
    {
      name: 'Francés',
      level: 'B1',
      details: 'Cursando actualmente en la universidad',
      percent: 58,
    },
  ] as CvLanguageItem[],
};
