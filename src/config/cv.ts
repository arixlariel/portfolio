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

export const cvConfig = {
  fullName: 'Ariel Bustillo León',
  degreeTitle: 'Ingeniería Informática · Universidad de Huelva',
  location: 'Jerez de la Frontera / Huelva, España',
  email: 'arielbustilloleon@gmail.com',
  pdfDownloadFilename: 'Ariel_Bustillo_Leon_CV.pdf',
  about:
    'Estudiante de 2.º curso de Ingeniería Informática en la Universidad de Huelva, en búsqueda activa de oportunidades y ampliando continuamente mis habilidades técnicas. Fuera del código me apasiona el montaje de PCs a medida, la luthería y técnica de guitarras eléctricas, y competir en voleibol (equipo universitario y 2.ª División Andaluza).',
  highlights: [
    'Disponibilidad completa e inmediata',
    'Residencia en España',
    'Carné de conducir B · Vehículo propio',
    'Comprometido y con don de gentes',
  ],
  education: [
    {
      period: '2026 – Actualidad',
      title: 'Grado en Ingeniería Informática',
      institution: 'Universidad de Huelva',
    },
    {
      period: '2026',
      title: 'Formación Certificada en IA & Prompt Engineering',
      institution: 'Founderz & Microsoft',
    },
    {
      period: '2025',
      title: 'Estudios de Grado en Ingeniería Eléctrica',
      institution: 'Universidad de Córdoba',
    },
    {
      period: '2025',
      title: 'Formación Certificada en Economía Circular',
      institution: 'Junta de Andalucía & Ecoembes',
    },
    {
      period: '2024',
      title: 'Bachillerato Científico-Tecnológico (Física, Química y Tecnología)',
      institution: 'IES La Granja',
    },
  ] as CvTimelineItem[],
  experience: [
    {
      period: '2026 – Actualidad',
      title: 'Fundador y Organizador',
      institution: 'Google Developer Group on Campus Universidad de Huelva',
    },
    {
      period: '2026',
      title: 'Desarrollo Web',
      institution: 'Proyectos personales y plataformas open source',
    },
    {
      period: '2025 – Actualidad',
      title: 'Montaje y Luthería de Guitarras Eléctricas',
      institution: 'Proyectos a medida',
    },
    {
      period: '2024 – Actualidad',
      title: 'Edición de Foto y Vídeo · Traducción Español – Inglés',
      institution: 'Creador de contenido en YouTube',
    },
    {
      period: '2021 – Actualidad',
      title: 'Montaje de PCs a Medida (+8 equipos gaming y mantenimiento)',
      institution: 'Marca personal',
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
      details: 'Máxima puntuación · C2 Cambridge previsto 2026',
      percent: 90,
    },
    {
      name: 'Francés',
      level: 'A2',
      details: 'Cursando actualmente en la universidad',
      percent: 42,
    },
  ] as CvLanguageItem[],
};
