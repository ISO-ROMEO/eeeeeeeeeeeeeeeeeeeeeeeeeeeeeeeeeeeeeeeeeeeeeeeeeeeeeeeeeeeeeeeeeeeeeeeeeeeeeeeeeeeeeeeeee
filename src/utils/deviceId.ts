const DEVICE_ID_STORAGE_KEY = 'fh_device_id_v1';
const VIEWED_REELS_KEY = 'fh_reel_viewed_v1';
const SHARED_REELS_KEY = 'fh_reel_shared_v1';
const LIKED_REELS_KEY = 'fh_reel_liked_v1';

const DEVICE_ID_RE = /^dev_[a-zA-Z0-9]{16,48}$/;

let inMemoryDeviceId: string | null = null;
const inMemorySets = new Map<string, Set<string>>();

function generateRandomHex(bytes = 12): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint8Array(bytes);
      crypto.getRandomValues(buf);
      return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (err) {
    console.warn('[deviceId] crypto.getRandomValues unavailable, using fallback:', err);
  }
  let out = '';
  while (out.length < bytes * 2) {
    out += Math.random().toString(16).slice(2);
  }
  return out.slice(0, bytes * 2);
}

export function isValidDeviceId(value: string | null | undefined): value is string {
  return typeof value === 'string' && DEVICE_ID_RE.test(value);
}

/**
 * Returns a persistent, privacy-safe random device identifier (`dev_<24 hex>`)
 * used to deduplicate Mishkah views, likes, and shares per device without login.
 */
export function getDeviceId(): string {
  if (isValidDeviceId(inMemoryDeviceId)) {
    return inMemoryDeviceId;
  }

  try {
    const stored = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (isValidDeviceId(stored)) {
      inMemoryDeviceId = stored;
      return stored;
    }
  } catch (err) {
    console.warn('[deviceId] Failed to read device ID from storage:', err);
  }

  const generated = `dev_${generateRandomHex(12)}`;
  inMemoryDeviceId = generated;
  try {
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, generated);
  } catch (err) {
    console.warn('[deviceId] Failed to persist device ID to storage:', err);
  }
  return generated;
}

function readIdSet(key: string): Set<string> {
  const mem = inMemorySets.get(key);
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const set = new Set<string>(
          parsed.filter((item): item is string => typeof item === 'string' && item.length > 0 && item.length <= 128)
        );
        if (mem) {
          mem.forEach((id) => set.add(id));
        }
        inMemorySets.set(key, set);
        return set;
      }
    }
  } catch (err) {
    console.warn(`[deviceId] Failed to read "${key}" from storage:`, err);
  }
  if (mem) return new Set(mem);
  const empty = new Set<string>();
  inMemorySets.set(key, empty);
  return empty;
}

function writeIdSet(key: string, set: Set<string>): void {
  // Keep bounded to the most recent 500 IDs to stay well within storage limits
  const trimmed = Array.from(set).slice(-500);
  const nextSet = new Set(trimmed);
  inMemorySets.set(key, nextSet);
  try {
    window.localStorage.setItem(key, JSON.stringify(trimmed));
  } catch (err) {
    console.warn(`[deviceId] Failed to write "${key}" to storage:`, err);
  }
}

export function hasCachedReelView(reelId: string): boolean {
  return readIdSet(VIEWED_REELS_KEY).has(reelId);
}

export function markCachedReelView(reelId: string): void {
  const set = readIdSet(VIEWED_REELS_KEY);
  set.add(reelId);
  writeIdSet(VIEWED_REELS_KEY, set);
}

export function hasCachedReelShare(reelId: string): boolean {
  return readIdSet(SHARED_REELS_KEY).has(reelId);
}

export function markCachedReelShare(reelId: string): void {
  const set = readIdSet(SHARED_REELS_KEY);
  set.add(reelId);
  writeIdSet(SHARED_REELS_KEY, set);
}

export function getCachedLikedReelIds(): Set<string> {
  return readIdSet(LIKED_REELS_KEY);
}

export function setCachedReelLike(reelId: string, liked: boolean): void {
  const set = readIdSet(LIKED_REELS_KEY);
  if (liked) set.add(reelId);
  else set.delete(reelId);
  writeIdSet(LIKED_REELS_KEY, set);
}

export function replaceCachedLikedReelIds(ids: Iterable<string>): void {
  writeIdSet(LIKED_REELS_KEY, new Set(ids));
}
