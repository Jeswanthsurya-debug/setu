/** Central constants: no magic numbers or strings elsewhere. */
export const LOCALE = { en: 'en-IN', ta: 'ta-IN', hi: 'hi-IN' }; // also used as the speech-recognition language
export const FONTS = { ta: 'Noto+Sans+Tamil:wght@400;600', hi: 'Noto+Sans+Devanagari:wght@400;600' };
export const HISTORY_KEY = 'setu.history';
export const MAX_HISTORY = 5;
export const MAX_IMAGE_PX = 1280;
export const JPEG_QUALITY = 0.8;
export const GEO_TIMEOUT_MS = 10000;
export const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
