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
  degreeTitle: 'Ingeniería Informática',
  location: 'Jerez de la Frontera / Huelva, España',
  email: 'arielbustilloleon@gmail.com',
  pdfDownloadFilename: 'Ariel_Bustillo_Leon_CV.pdf',
  about:
    'Estudiante de 2.º curso de Ingeniería Informática en la Universidad de Huelva, en búsqueda activa de oportunidades y ampliando continuamente mis habilidades técnicas. Fuera del código me apasiona el montaje de PCs a medida, la luthería y técnica de guitarras eléctricas, y competir en voleibol (equipo universitario y 2.ª División Andaluza).',
  highlights: [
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
      title: 'Formación Certificada en IA & Prompt Engineering',
      institution: 'Founderz, Microsoft',
    },
    {
      period: '2025',
      title: 'Grado en Ingeniería Eléctrica',
      institution: 'Universidad de Córdoba',
    },
    {
      period: '2025',
      title: 'Formación Certificada en Economía Circular',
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
      title: 'Fundador y Organizador',
      institution: 'Google Developer Group on Campus Universidad de Huelva',
    },
    {
      period: '2026 – Presente',
      title: 'Desarrollo Web',
      institution: 'Soluciones ad hoc con IA Agéntica',
    },
    {
      period: '2025',
      title: 'Montaje y Luthería de Guitarras Eléctricas',
      institution: 'Marca personal',
    },
    {
      period: '2024 – 2025',
      title: 'Edición de Foto y Vídeo · Traducción Español ↔ Inglés',
      institution: 'Creador de contenido en YouTube',
    },
    {
      period: '2021 – 2026',
      title: 'Diseño, Montaje y Mantenimiento de PCs Gaming',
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
