import { STUDIO_I18N, getActiveLang } from '@/features/i18n/studio-i18n';

const ribbonsWrap = document.querySelector<HTMLElement>('.kinetic-ribbons');
const ribbonsToggle = document.querySelector<HTMLButtonElement>('[data-ribbons-toggle]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function syncRibbonsToggleLabel() {
  if (!ribbonsToggle || !ribbonsWrap) return;
  const dict = STUDIO_I18N[getActiveLang()];
  const paused = ribbonsWrap.classList.contains('is-paused');
  const label = paused ? dict.goodiesPlayRibbons : dict.goodiesPauseRibbons;
  ribbonsToggle.setAttribute('data-paused', paused ? 'true' : 'false');
  ribbonsToggle.setAttribute('aria-label', label);
  ribbonsToggle.setAttribute('title', label);
}

interface RibbonController {
  band: HTMLElement;
  track: HTMLElement;
  primary: HTMLElement;
  dir: number;
  speed: number;
  speedBoost: number;
  groupW: number;
  offset: number;
  inertia: number;
  isDragging: boolean;
  isHovered: boolean;
  lastX: number;
  lastTime: number;
  dragVel: number;
  ensureCoverage: () => void;
  apply: () => void;
}

const wrapMod = (value: number, mod: number) => {
  if (mod <= 0) return 0;
  return (((value % mod) + mod) % mod) - mod;
};

const controllers: RibbonController[] = [];

if (!reducedMotion) {
  document.querySelectorAll<HTMLElement>('[data-ribbon-band]').forEach((band) => {
    const track = band.querySelector<HTMLElement>('[data-ribbon-track]');
    const primary = band.querySelector<HTMLElement>('[data-ribbon-primary]');
    if (!track || !primary) return;

    const ctrl: RibbonController = {
      band,
      track,
      primary,
      dir: Number(band.dataset.ribbonDir || '1'),
      speed: Number(band.dataset.ribbonSpeed || '48'),
      speedBoost: 1,
      groupW: 0,
      offset: 0,
      inertia: 0,
      isDragging: false,
      isHovered: false,
      lastX: 0,
      lastTime: 0,
      dragVel: 0,
      ensureCoverage() {
        const singleW = primary.getBoundingClientRect().width;
        if (singleW < 10) return;
        this.groupW = singleW;
        const bandW = Math.max(window.innerWidth * 1.15, band.getBoundingClientRect().width);
        // Guarantees content always spans beyond [-groupW, +bandW*2.2] so zero gaps can ever appear
        const neededGroups = Math.max(4, Math.ceil((bandW * 2.2) / singleW) + 2);
        while (track.children.length < neededGroups) {
          const clone = primary.cloneNode(true) as HTMLElement;
          clone.removeAttribute('data-ribbon-primary');
          clone.setAttribute('aria-hidden', 'true');
          clone.setAttribute('data-ribbon-clone-group', '');
          clone.querySelectorAll<HTMLElement>('[data-cv-highlight-idx]').forEach((el) => {
            const idx = el.getAttribute('data-cv-highlight-idx');
            el.removeAttribute('data-cv-highlight-idx');
            if (idx !== null) el.setAttribute('data-cv-highlight-clone', idx);
            const labelEl = el.querySelector<HTMLElement>('[data-cv-highlight-label]');
            labelEl?.removeAttribute('data-cv-highlight-label');
          });
          track.appendChild(clone);
        }
        this.offset = wrapMod(this.offset, this.groupW);
        band.dataset.ribbonCopies = String(track.children.length);
        this.apply();
      },
      apply() {
        track.style.transform = `translate3d(${this.offset.toFixed(2)}px, 0, 0)`;
        band.dataset.ribbonOffset = this.offset.toFixed(1);
      },
    };

    band.addEventListener('pointerenter', () => {
      ctrl.isHovered = true;
    });
    band.addEventListener('pointerleave', () => {
      ctrl.isHovered = false;
    });

    band.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      ctrl.isDragging = true;
      ctrl.inertia = 0;
      ctrl.dragVel = 0;
      ctrl.lastX = e.clientX;
      ctrl.lastTime = performance.now();
      band.classList.add('is-dragging');
      try {
        band.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failures on synthetic events
      }
    });

    band.addEventListener('pointermove', (e) => {
      if (!ctrl.isDragging) return;
      const now = performance.now();
      const dx = e.clientX - ctrl.lastX;
      const dtMs = Math.max(4, now - ctrl.lastTime);
      ctrl.lastX = e.clientX;
      ctrl.lastTime = now;
      const instVel = (dx / dtMs) * 1000;
      ctrl.dragVel = ctrl.dragVel * 0.45 + instVel * 0.55;
      if (ctrl.groupW > 0) {
        ctrl.offset = wrapMod(ctrl.offset + dx, ctrl.groupW);
        ctrl.apply();
      }
    });

    const endDrag = () => {
      if (!ctrl.isDragging) return;
      ctrl.isDragging = false;
      band.classList.remove('is-dragging');
      ctrl.inertia = Math.max(-2200, Math.min(2200, ctrl.dragVel));
    };

    band.addEventListener('pointerup', endDrag);
    band.addEventListener('pointercancel', endDrag);
    band.addEventListener('lostpointercapture', endDrag);

    band.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        ctrl.inertia -= 520;
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        ctrl.inertia += 520;
      } else if (e.key === ' ') {
        e.preventDefault();
        ribbonsWrap?.classList.toggle('is-paused');
        syncRibbonsToggleLabel();
      }
    });

    controllers.push(ctrl);
  });

  const refreshAllRibbons = () => controllers.forEach((c) => c.ensureCoverage());
  refreshAllRibbons();
  window.addEventListener('resize', refreshAllRibbons, { passive: true });
  document.fonts?.ready.then(refreshAllRibbons);

  let lastFrame = performance.now();
  let tabVisible = !document.hidden;
  let ribbonsVisible = true;
  if (ribbonsWrap && typeof IntersectionObserver !== 'undefined') {
    const ribbonObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        ribbonsVisible = entry.isIntersecting;
        if (ribbonsVisible) lastFrame = performance.now();
      },
      { rootMargin: '140px 0px' },
    );
    ribbonObserver.observe(ribbonsWrap);
  }
  document.addEventListener('visibilitychange', () => {
    tabVisible = !document.hidden;
    if (tabVisible) lastFrame = performance.now();
  });

  const stepRibbons = (now: number) => {
    requestAnimationFrame(stepRibbons);
    if (!tabVisible || !ribbonsVisible) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) * 0.001));
    lastFrame = now;
    const globallyPaused = Boolean(ribbonsWrap?.classList.contains('is-paused'));

    for (const ctrl of controllers) {
      if (ctrl.groupW <= 0) {
        ctrl.ensureCoverage();
        continue;
      }
      if (ctrl.isDragging) continue;

      let delta = 0;
      if (Math.abs(ctrl.inertia) > 1.5) {
        delta += ctrl.inertia * dt;
        ctrl.inertia *= Math.pow(0.08, dt);
      } else {
        ctrl.inertia = 0;
      }

      if (ctrl.speedBoost > 1.03) {
        ctrl.speedBoost = 1 + (ctrl.speedBoost - 1) * Math.pow(0.28, dt);
        ctrl.band.dataset.ribbonBoost = '1';
      } else {
        ctrl.speedBoost = 1;
        ctrl.band.dataset.ribbonBoost = '0';
      }

      if (!globallyPaused && !ctrl.isHovered) {
        delta += -ctrl.dir * ctrl.speed * ctrl.speedBoost * dt;
      }

      if (delta !== 0) {
        ctrl.offset = wrapMod(ctrl.offset + delta, ctrl.groupW);
        ctrl.apply();
      }
    }
  };

  requestAnimationFrame(stepRibbons);
}

window.addEventListener('studio:langchange', () => {
  const labels = STUDIO_I18N[getActiveLang()].cvHighlights;
  ribbonsWrap?.querySelectorAll<HTMLElement>('[data-cv-highlight-idx], [data-cv-highlight-clone]').forEach(el => {
    const index = Number(el.dataset.cvHighlightIdx ?? el.dataset.cvHighlightClone);
    const label = el.querySelector('span:last-child');
    if (label) label.textContent = labels[index];
  });
  syncRibbonsToggleLabel();
  controllers.forEach(ctrl => ctrl.ensureCoverage());
});

syncRibbonsToggleLabel();

ribbonsToggle?.addEventListener('click', () => {
  ribbonsWrap?.classList.toggle('is-paused');
  syncRibbonsToggleLabel();
});

export { controllers };
