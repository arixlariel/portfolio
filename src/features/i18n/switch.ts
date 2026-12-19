const labels = [
  '[data-i18n]', '.row-summary', '[data-cv-lang-name]', '[data-cv-lang-level]',
  '[data-cv-lang-details]', '[data-cv-item-period]', '[data-cv-item-title]', '[data-cv-item-inst]',
  'script[type="application/ld+json"]',
].join(',');
const attributes = [
  '[data-i18n-aria]', '[data-i18n-placeholder]', '.hud-cv-btn', '[data-print-cv]',
  '.kinetic-ribbons', '[data-ribbon-band]', 'link[rel="canonical"]', 'meta[name="description"]',
  'meta[property="og:description"]', 'meta[name="twitter:description"]',
  'meta[property^="og:locale"]', 'meta[property="og:url"]', 'meta[name="twitter:url"]',
].join(',');

export function setupLanguageSwitch(toggle: HTMLAnchorElement) {
  let pending = false;
  toggle.addEventListener('click', async event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (pending) return;
    pending = true;
    const url = toggle.href;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Language unavailable');
      const next = new DOMParser().parseFromString(await response.text(), 'text/html');
      const root = document.documentElement;
      const current = document.querySelectorAll(labels + ',' + attributes);
      const translated = next.querySelectorAll(labels + ',' + attributes);
      if (next.documentElement.lang !== toggle.hreflang || root.dataset.builtSha !== next.documentElement.dataset.builtSha ||
          current.length !== translated.length) throw new Error('Incompatible translation');

      const anchors = document.querySelectorAll(
        '.hero, #works, .clay-row:not([inert]), #knockout-card.is-open, #goodies, .cluster-label-wrap, [data-chaos-card], #contact, .quiet-form',
      );
      const anchor = [...anchors].reverse().find(el => el.getBoundingClientRect().top <= innerHeight / 3);
      const top = anchor?.getBoundingClientRect().top ?? 0;
      const atEnd = scrollY + root.clientHeight >= root.scrollHeight - 1;
      root.lang = root.dataset.lang = next.documentElement.lang;
      current.forEach((el, i) => {
        const source = translated[i];
        if (el.matches(labels)) el.textContent = source.textContent;
        for (const name of ['aria-label', 'placeholder', 'href', 'hreflang', 'content']) {
          const value = source.getAttribute(name);
          if (value !== null) el.setAttribute(name, value);
        }
      });
      document.querySelector('.scroll-cue')!.firstChild!.textContent = next.querySelector('.scroll-cue')!.firstChild!.textContent;
      history.replaceState(history.state, '', url);
      window.dispatchEvent(new Event('studio:langchange'));
      const delta = (anchor?.getBoundingClientRect().top ?? 0) - top;
      scrollBy({ top: atEnd ? root.scrollHeight : delta, behavior: 'instant' });
    } catch {
      location.assign(url);
    } finally {
      pending = false;
    }
  });
}
