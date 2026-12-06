import cvData from '@/data/cv.json';

export function downloadCvPdf(): void {
  if (typeof window === 'undefined') return;
  const activeLang = document.documentElement.getAttribute('data-lang') || document.documentElement.lang;
  const lang = activeLang === 'en' ? 'en' : 'es';
  const base = (import.meta.env.BASE_URL || '/portfolio/').replace(/\/?$/, '/');
  const href = `${base}cv-${lang}.pdf`;
  const downloadName = `${cvData.locales[lang].printDocumentTitle}.pdf`;

  const link = document.createElement('a');
  link.href = href;
  link.download = downloadName;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function triggerPrintCv(): void {
  if (typeof window === 'undefined') return;
  const lang = document.documentElement.getAttribute('data-lang') === 'en' ? 'en' : 'es';
  const prevTitle = document.title;
  document.title = cvData.locales[lang].printDocumentTitle;

  const restoreTitle = () => {
    document.title = prevTitle;
    window.removeEventListener('afterprint', restoreTitle);
  };
  window.addEventListener('afterprint', restoreTitle, { once: true });

  window.print();
  window.setTimeout(restoreTitle, 1500);
}
