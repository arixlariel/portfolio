import cvData from '@/data/cv.json';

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

export const CV_PROGRAMMING_LANGUAGES = cvData.programmingLanguages;

export const cvConfig = {
  fullName: cvData.fullName,
  degreeTitle: cvData.locales.es.degreeTitle,
  location: cvData.locales.es.location,
  email: cvData.email,
  printDocumentTitles: {
    es: cvData.locales.es.printDocumentTitle,
    en: cvData.locales.en.printDocumentTitle,
  },
  about: cvData.locales.es.about,
  highlights: cvData.locales.es.highlights,
  education: cvData.locales.es.education as CvTimelineItem[],
  experience: cvData.locales.es.experience as CvTimelineItem[],
  languages: cvData.locales.es.languages as CvLanguageItem[],
};
