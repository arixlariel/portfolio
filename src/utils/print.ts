import cvData from '@/data/cv.json';

export function triggerPrintCv(): void {
  if (typeof window === 'undefined') return;
  const lang = document.documentElement.getAttribute('data-lang') === 'en' ? 'en' : 'es';
  const prevTitle = document.title;
  const targetTitle = cvData.locales[lang].printDocumentTitle;

  document.title = targetTitle;

  const restoreTitle = () => {
    document.title = prevTitle;
    window.removeEventListener('afterprint', restoreTitle);
  };
  window.addEventListener('afterprint', restoreTitle, { once: true });

  window.print();

  // Fallback for browsers where afterprint does not fire reliably
  window.setTimeout(restoreTitle, 1500);
}
