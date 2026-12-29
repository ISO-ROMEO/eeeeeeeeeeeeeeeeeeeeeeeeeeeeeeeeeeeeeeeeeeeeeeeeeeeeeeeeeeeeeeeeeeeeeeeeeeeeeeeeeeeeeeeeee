import type { RecitationReadingMode } from '../../types';

export type ReaderMode = 'flow' | 'pages' | 'ayah';
export type PaperTone = 'default' | 'parchment' | 'sepia' | 'night';
export type LineSpacing = 'normal' | 'relaxed' | 'airy';

export const LAST_READ_KEY = 'fareed_last_read_v1';
export const PAPER_TONE_KEY = 'fareed_mushaf_paper_v1';
export const LINE_SPACING_KEY = 'fareed_mushaf_spacing_v1';
export const WORD_TRACK_KEY = 'fareed_mushaf_word_track_v1';

export function normalizeReaderMode(mode: RecitationReadingMode): ReaderMode {
  if (mode === 'mushaf' || mode === 'pages') return 'pages';
  if (mode === 'ayah') return 'ayah';
  return 'flow';
}

export function readLocalPref<T extends string>(key: string, fallback: T, allowed: T[]): T {
  try {
    const val = localStorage.getItem(key) as T | null;
    if (val && allowed.includes(val)) return val;
  } catch (err) {
    console.warn(`[readerPrefs] Failed to read "${key}" from localStorage:`, err);
  }
  return fallback;
}

export function saveLastRead(surahNumber: number, surahName: string, ayahNumber: number, page: number) {
  try {
    localStorage.setItem(
      LAST_READ_KEY,
      JSON.stringify({ surahNumber, surahName, ayahNumber, page, updatedAt: Date.now() })
    );
  } catch (err) {
    console.warn('[readerPrefs] Failed to save last read position:', err);
  }
}
