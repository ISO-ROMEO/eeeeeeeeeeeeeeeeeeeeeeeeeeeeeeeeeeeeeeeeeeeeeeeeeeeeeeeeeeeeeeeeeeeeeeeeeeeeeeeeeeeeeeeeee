import type { Recitation } from '../types';
import {
  SURAH_076_SHA256,
  SURAH_076_VERIFIED_TIMING,
  getSurah076TimingForRecitation,
} from './surah076Timing';
import { isFirestoreAudioUrl } from '../services/firestoreAudioStore';
import { isGoogleDriveStoragePath } from '../services/googleDriveStore';

function localRecitationUrl(relativePath: string): string {
  const base = (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '');
  const clean = relativePath.replace(/^\/+/, '');
  return `${base}/${clean}`;
}

/**
 * Built-in Quran recitations packaged directly inside the app bundle / APK.
 *
 * Why:
 * - Zero dependency on Firebase Storage or paid cloud buckets.
 * - Instant offline playback on first open.
 * - Travels automatically when the APK is shared peer-to-peer (e.g. SHAREit),
 *   without ever bundling user accounts, sessions, or private bookmarks.
 */
export const BUNDLED_RECITATIONS: Recitation[] = [
  {
    id: 'bundled-surah-076',
    surahNumber: 76,
    surahName: 'الإنسان',
    rewaya: 'حفص عن عاصم',
    audioUrl: localRecitationUrl('audio/recitations/surah-076.mp3'),
    format: 'mp3',
    sha256: SURAH_076_SHA256,
    duration: 331,
    durationMs: 330762,
    status: 'published',
    listenCount: 0,
    isBundled: true,
    offlineReady: true,
    bundledSizeBytes: 3_969_507,
    timing: SURAH_076_VERIFIED_TIMING,
    createdAt: 1766257320000,
    updatedAt: 1797806400000,
  },
];

function isPlayableRecitationUrl(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (isFirestoreAudioUrl(trimmed)) return true;
  if (isGoogleDriveStoragePath(trimmed)) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^\/?(?:audio|uploads|assets)\//i.test(trimmed)) return true;
  return false;
}

/**
 * Applies verified built-in timing if a cloud recitation matches the bundled Surah 76 audio
 * (same sha256 or ~330.76s duration) and does not yet carry its own verified timing.
 */
function withVerifiedBuiltInTiming(item: Recitation): Recitation {
  const hasTiming = Boolean(
    item.timing &&
      item.timing.timingMode !== 'none' &&
      Array.isArray(item.timing.segments) &&
      item.timing.segments.length > 0
  );
  if (hasTiming) return item;

  const isSameSurah76Audio =
    item.surahNumber === 76 &&
    (item.sha256 === SURAH_076_SHA256 ||
      (item.durationMs !== undefined && Math.abs(item.durationMs - 330762) <= 1500) ||
      (item.duration !== undefined && Math.abs(item.duration - 331) <= 2));

  if (!isSameSurah76Audio) return item;

  return {
    ...item,
    timing: getSurah076TimingForRecitation(item.id),
  };
}

/**
 * Detects a corrupted/mismatched recitation record where a surah other than 76 (Al-Insan)
 * erroneously points to the bundled Surah 76 audio file or shares its exact SHA-256 hash.
 */
export function isMismatchedBundledSurah76Audio(item?: Partial<Recitation> | null): boolean {
  if (!item || typeof item.surahNumber !== 'number' || item.surahNumber === 76) return false;
  const url = String(item.audioUrl || '').trim();
  if (/audio\/recitations\/surah-076\.mp3(?:[?#]|$)/i.test(url)) return true;
  if (item.sha256 && item.sha256.trim().toLowerCase() === SURAH_076_SHA256) return true;
  return false;
}

export const DELETED_BUNDLED_STORAGE_KEY = 'fh_deleted_bundled_recitations_v1';

/**
 * Returns true if a Firestore record is a deletion tombstone for a built-in bundled recitation.
 */
export function isDeletedBundledTombstone(item?: Partial<Recitation> | null): boolean {
  if (!item) return false;
  if (item.hiddenBundled === true) return true;
  const url = String(item.audioUrl || '').trim();
  return /^deleted:\/\//i.test(url);
}

export function getLocallyDeletedBundledIds(): string[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(DELETED_BUNDLED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

export function markBundledRecitationDeletedLocally(id: string): void {
  if (typeof window === 'undefined' || !window.localStorage || !id) return;
  try {
    const next = new Set(getLocallyDeletedBundledIds());
    next.add(id);
    window.localStorage.setItem(DELETED_BUNDLED_STORAGE_KEY, JSON.stringify([...next]));
  } catch {
    // ignore storage quota errors
  }
}

export function unmarkBundledRecitationDeletedLocally(id: string): void {
  if (typeof window === 'undefined' || !window.localStorage || !id) return;
  try {
    const next = getLocallyDeletedBundledIds().filter((item) => item !== id);
    window.localStorage.setItem(DELETED_BUNDLED_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export function syncLocallyDeletedBundledIds(serverTombstoneIds: string[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const clean = Array.from(
      new Set(serverTombstoneIds.filter((x) => typeof x === 'string' && x.trim().length > 0))
    );
    window.localStorage.setItem(DELETED_BUNDLED_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Merges cloud recitations from Firestore with built-in bundled recitations.
 * - Deletion tombstones hide their matching bundled recitation ID across all devices.
 * - Published cloud entries override bundled entries ONLY when they carry a valid playable URL.
 * - Invalid/broken or mismatched cloud entries (e.g. another surah pointing to Surah 76 audio) are safely skipped.
 */
export function mergeRecitations(
  cloudList: Recitation[],
  options?: { hiddenBundledIds?: string[] }
): Recitation[] {
  const deletedBundledIds = new Set<string>([
    ...getLocallyDeletedBundledIds(),
    ...(options?.hiddenBundledIds || []),
  ]);

  const validCloud: Recitation[] = [];
  for (const item of cloudList) {
    if (!item) continue;
    if (isDeletedBundledTombstone(item)) {
      deletedBundledIds.add(item.id);
      continue;
    }
    if (isMismatchedBundledSurah76Audio(item)) continue;
    if (item.status !== 'draft' && !isPlayableRecitationUrl(item.audioUrl)) continue;
    validCloud.push(withVerifiedBuiltInTiming(item));
  }

  const cloudPublishedSurahs = new Set<number>();
  for (const item of validCloud) {
    if (item.audioUrl && item.status !== 'draft') {
      cloudPublishedSurahs.add(item.surahNumber);
    }
  }

  const merged: Recitation[] = [...validCloud];
  for (const bundled of BUNDLED_RECITATIONS) {
    if (deletedBundledIds.has(bundled.id)) continue;
    const alreadyExistsById = merged.some((r) => r.id === bundled.id);
    if (alreadyExistsById) continue;
    if (cloudPublishedSurahs.has(bundled.surahNumber)) continue;
    merged.push(bundled);
  }

  return merged.sort((a, b) => a.surahNumber - b.surahNumber);
}

export function isBundledRecitationId(id?: string | null): boolean {
  if (!id) return false;
  return BUNDLED_RECITATIONS.some((b) => b.id === id);
}
