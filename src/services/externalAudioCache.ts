import {
  cacheAudioFile,
  getCachedAudioUrl,
  isAudioCached,
  removeCachedAudio,
} from './audioCache';

export type ExternalAudioKind = 'reciter' | 'nasheed' | 'islamiyat';

export interface SavedExternalTrack {
  url: string;
  kind: ExternalAudioKind;
  title: string;
  artist: string;
  subtitle?: string;
  sizeBytes?: number;
  savedAt: number;
  meta?: Record<string, string | number>;
}

const STORAGE_KEY = 'fareed_offline_external_v1';
export const EXTERNAL_OFFLINE_UPDATED_EVENT = 'fareed-external-offline-updated';

function emitUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(EXTERNAL_OFFLINE_UPDATED_EVENT));
  }
}

export function loadSavedExternalTracks(kind?: ExternalAudioKind): SavedExternalTrack[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const list = parsed.filter(
      (item): item is SavedExternalTrack =>
        Boolean(item) &&
        typeof item.url === 'string' &&
        typeof item.title === 'string' &&
        (item.kind === 'reciter' || item.kind === 'nasheed' || item.kind === 'islamiyat')
    );
    const sorted = list.sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
    return kind ? sorted.filter((t) => t.kind === kind) : sorted;
  } catch {
    return [];
  }
}

function saveAllExternalTracks(items: SavedExternalTrack[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
  emitUpdated();
}

export function isTrackInOfflineIndex(url: string): boolean {
  if (!url) return false;
  return loadSavedExternalTracks().some((t) => t.url === url);
}

export async function downloadExternalTrackInApp(
  track: Omit<SavedExternalTrack, 'savedAt'>,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<boolean> {
  if (!track.url) return false;
  const ok = await cacheAudioFile(track.url, onProgress, signal);
  if (!ok) return false;
  const existing = loadSavedExternalTracks().filter((t) => t.url !== track.url);
  existing.unshift({ ...track, savedAt: Date.now() });
  saveAllExternalTracks(existing);
  return true;
}

export async function removeExternalTrackInApp(url: string): Promise<void> {
  if (!url) return;
  await removeCachedAudio(url);
  const next = loadSavedExternalTracks().filter((t) => t.url !== url);
  saveAllExternalTracks(next);
}

export async function resolveExternalPlayableUrl(url: string): Promise<string> {
  if (!url) return url;
  return getCachedAudioUrl(url);
}

export async function verifyExternalTrackCached(url: string): Promise<boolean> {
  return isAudioCached(url);
}

export function formatBytesArabic(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} م.ب`;
  const kb = Math.max(1, Math.round(bytes / 1024));
  return `${kb} ك.ب`;
}
