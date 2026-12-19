export interface StudioScrollState {
  scroll: number;
  dark: number;
  vel: number;
  quake: number;
  alienSuper: number;
  alienDizzy: number;
}

declare global {
  interface Window {
    __studioScroll?: StudioScrollState;
  }
}
