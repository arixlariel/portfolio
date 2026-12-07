/**
 * Procedural Web Audio micro-sounds synthesized mathematically via AudioContext.
 * Zero external audio assets; disabled (muted) by default until toggled on.
 */

export const SOUND_STORAGE_KEY = 'arixlariel-portfolio-sound';
export type UiSoundKind = 'click' | 'palette' | 'theme' | 'lang' | 'toggle';

let sharedCtx: AudioContext | null = null;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) {
      window.localStorage.setItem(SOUND_STORAGE_KEY, 'on');
    } else {
      window.localStorage.removeItem(SOUND_STORAGE_KEY);
    }
  } catch {}
}

export function toggleSound(): boolean {
  const next = !isSoundEnabled();
  setSoundEnabled(next);
  if (next) {
    playUiSound('toggle', true);
  }
  return next;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctor();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

interface ThemeAcousticProfile {
  wave: OscillatorType;
  baseHz: number;
  interval: number;
  decay: number;
  gain: number;
}

const THEME_PROFILES: Record<string, ThemeAcousticProfile> = {
  aurora: { wave: 'sine', baseHz: 528, interval: 1.5, decay: 0.09, gain: 0.032 },
  cyberpunk: { wave: 'sawtooth', baseHz: 320, interval: 1.25, decay: 0.055, gain: 0.022 },
  japon: { wave: 'triangle', baseHz: 440, interval: 1.333, decay: 0.12, gain: 0.03 },
  voynich: { wave: 'triangle', baseHz: 392, interval: 1.498, decay: 0.11, gain: 0.028 },
  antiguo: { wave: 'sine', baseHz: 349.23, interval: 1.414, decay: 0.11, gain: 0.03 },
  mixteca: { wave: 'triangle', baseHz: 415.3, interval: 1.2, decay: 0.1, gain: 0.028 },
};

export function playUiSound(kind: UiSoundKind = 'click', force = false): void {
  if (!force && !isSoundEnabled()) return;
  if (prefersReducedMotion()) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const theme = document.documentElement.getAttribute('data-theme') || 'aurora';
  const profile = THEME_PROFILES[theme] || THEME_PROFILES.aurora;
  const now = ctx.currentTime;

  const notes: number[] =
    kind === 'palette'
      ? [profile.baseHz, profile.baseHz * profile.interval]
      : kind === 'theme'
        ? [profile.baseHz * 0.85, profile.baseHz * 1.15, profile.baseHz * profile.interval]
        : kind === 'lang'
          ? [profile.baseHz * 1.12, profile.baseHz * 0.94]
          : kind === 'toggle'
            ? [profile.baseHz, profile.baseHz * 1.25]
            : [profile.baseHz];

  notes.forEach((freq, idx) => {
    const start = now + idx * 0.038;
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = profile.wave;
    osc.frequency.setValueAtTime(freq, start);
    if (kind === 'click') {
      osc.frequency.exponentialRampToValueAtTime(freq * 1.08, start + profile.decay);
    }

    gainNode.gain.setValueAtTime(0.0001, start);
    gainNode.gain.exponentialRampToValueAtTime(profile.gain, start + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, start + profile.decay);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + profile.decay + 0.015);
  });
}
