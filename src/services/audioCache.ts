import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import {
  fetchFirestoreAudioBlob,
  getFirestoreAudioCachedBytes,
  idbClearAllFirestoreAudio,
  isFirestoreAudioCached,
  isFirestoreAudioUrl,
  removeCachedFirestoreAudioByUrl,
  resolvePlayableFirestoreAudioUrl,
} from './firestoreAudioStore';
import {
  extractGoogleDriveFileId,
  fetchGoogleDriveAudioBlob,
  getGoogleDrivePlaybackCandidates,
} from './googleDriveStore';

const AUDIO_CACHE_NAME = 'fareed-quran-audio-v2';
export const AUDIO_CACHE_UPDATED_EVENT = 'fareed-audio-cache-updated';

function notifyAudioCacheUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUDIO_CACHE_UPDATED_EVENT));
  }
}

function getCacheKey(url: string): string {
  return encodeURIComponent(url.trim());
}

export function inferMediaMimeType(rawContentType: string, url: string): string {
  const ct = (rawContentType || '').split(';')[0].trim().toLowerCase();
  if (ct.startsWith('audio/') || ct.startsWith('video/')) {
    return ct;
  }
  const cleanUrl = (url || '').split('?')[0].split('#')[0].toLowerCase();
  if (cleanUrl.endsWith('.mp4') || cleanUrl.endsWith('.m4v')) return 'video/mp4';
  if (cleanUrl.endsWith('.webm')) return 'video/webm';
  if (cleanUrl.endsWith('.mov')) return 'video/quicktime';
  if (cleanUrl.endsWith('.m4a')) return 'audio/mp4';
  if (cleanUrl.endsWith('.ogg') || cleanUrl.endsWith('.opus')) return 'audio/ogg';
  if (cleanUrl.endsWith('.wav')) return 'audio/wav';
  if (cleanUrl.endsWith('.aac')) return 'audio/aac';
  return 'audio/mpeg';
}

const VIDEO_EXT_RE = /\.(mp4|m4v|webm|mov|mkv|avi|3gp|3g2)(?:[?#]|$)/i;

export function isVideoMediaUrl(url: string): boolean {
  if (!url) return false;
  if (VIDEO_EXT_RE.test(url)) return true;
  if (/kind=video/i.test(url)) return true;
  return false;
}

export function getNativeFilePath(url: string): string {
  const trimmed = (url || '').trim();
  let h1 = 5381;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed.charCodeAt(i);
    h1 = ((h1 << 5) + h1 + ch) >>> 0;
    h2 = Math.imul(h2 ^ ch, 0x01000193) >>> 0;
  }
  const cleanUrl = trimmed.split('?')[0].split('#')[0].toLowerCase();
  const extMatch = cleanUrl.match(/\.(mp3|m4a|ogg|opus|wav|aac|mp4|m4v|webm)$/);
  const ext = extMatch ? extMatch[1] : 'mp3';
  return `recitations/audio_${h1.toString(16)}_${h2.toString(16)}.${ext}`;
}

export async function isAudioCached(url: string): Promise<boolean> {
  if (!url) return false;
  if (isFirestoreAudioUrl(url)) {
    return isFirestoreAudioCached(url);
  }
  if (Capacitor.isNativePlatform()) {
    try {
      await Filesystem.stat({
        path: getNativeFilePath(url),
        directory: Directory.Data,
      });
      return true;
    } catch {
      return false;
    }
  }
  if (!('caches' in window)) return false;
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const match = await cache.match(url.trim());
    return Boolean(match);
  } catch {
    return false;
  }
}

export async function cacheAudioFile(
  url: string,
  onProgress?: (percent: number) => void,
  signal?: AbortSignal
): Promise<boolean> {
  const normalizedUrl = (url || '').trim();
  if (!normalizedUrl || signal?.aborted) return false;
  // Strictly NEVER cache video files locally (Mishkat streams in byte-range chunks only).
  if (isVideoMediaUrl(normalizedUrl)) return false;
  if (isFirestoreAudioUrl(normalizedUrl)) {
    try {
      await fetchFirestoreAudioBlob(normalizedUrl, { onProgress, signal });
      if (signal?.aborted) return false;
      notifyAudioCacheUpdated();
      return true;
    } catch (err) {
      console.warn('Failed to cache Firestore chunked audio:', err);
      return false;
    }
  }
  const driveFileId = extractGoogleDriveFileId(normalizedUrl);
  try {
    onProgress?.(5);
    if (driveFileId) {
      const driveBlob = await fetchGoogleDriveAudioBlob(driveFileId, { onProgress, signal });
      if (signal?.aborted || !driveBlob || driveBlob.size < 1024) {
        return false;
      }
      const contentType = inferMediaMimeType(driveBlob.type, normalizedUrl);
      if (Capacitor.isNativePlatform()) {
        const buf = new Uint8Array(await driveBlob.arrayBuffer());
        if (signal?.aborted) return false;
        await Filesystem.writeFile({
          path: getNativeFilePath(normalizedUrl),
          data: uint8ToBase64(buf),
          directory: Directory.Data,
          recursive: true,
        });
        onProgress?.(100);
        notifyAudioCacheUpdated();
        return true;
      }
      if ('caches' in window) {
        const cache = await caches.open(AUDIO_CACHE_NAME);
        await cache.put(
          normalizedUrl,
          new Response(driveBlob, {
            headers: { 'Content-Type': contentType, 'Content-Length': String(driveBlob.size) },
          })
        );
        onProgress?.(100);
        notifyAudioCacheUpdated();
        return true;
      }
      return false;
    }
    const response = await fetch(normalizedUrl, { signal });
    if (!response.ok || signal?.aborted) return false;
    const rawContentType = (response.headers.get('content-type') || '').toLowerCase();
    if (
      rawContentType.startsWith('video/') ||
      rawContentType.includes('text/html') ||
      rawContentType.includes('application/json')
    ) {
      return false;
    }

    const total = Number(response.headers.get('content-length') || 0);
    // Safety guard against accidentally caching huge files into RAM on mobile WebView
    const MAX_CACHE_BYTES = Capacitor.isNativePlatform() ? 45 * 1024 * 1024 : 80 * 1024 * 1024;
    if (total > MAX_CACHE_BYTES) {
      return false;
    }

    const reader = response.body?.getReader();
    let chunks: Uint8Array[] = [];
    let loaded = 0;

    if (reader) {
      while (true) {
        if (signal?.aborted) {
          await reader.cancel().catch(() => {});
          chunks.length = 0;
          return false;
        }
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          loaded += value.byteLength;
          if (loaded > MAX_CACHE_BYTES) {
            await reader.cancel().catch(() => {});
            chunks.length = 0;
            return false;
          }
          chunks.push(value);
          if (total > 0) {
            onProgress?.(Math.min(96, Math.round((loaded / total) * 90) + 5));
          }
        }
      }
    } else {
      const buf = new Uint8Array(await response.arrayBuffer());
      if (buf.byteLength > MAX_CACHE_BYTES) return false;
      chunks = [buf];
      loaded = buf.byteLength;
    }

    if (signal?.aborted || loaded < 1024) {
      chunks.length = 0;
      return false;
    }
    const contentType = inferMediaMimeType(rawContentType, normalizedUrl);

    if (Capacitor.isNativePlatform()) {
      const combined = new Uint8Array(loaded);
      let offset = 0;
      for (const chunk of chunks) {
        combined.set(chunk, offset);
        offset += chunk.byteLength;
      }
      chunks.length = 0;
      const base64 = uint8ToBase64(combined);
      await Filesystem.writeFile({
        path: getNativeFilePath(normalizedUrl),
        data: base64,
        directory: Directory.Data,
        recursive: true,
      });
      onProgress?.(100);
      notifyAudioCacheUpdated();
      return true;
    }

    if ('caches' in window) {
      const cache = await caches.open(AUDIO_CACHE_NAME);
      const blob = new Blob(chunks as BlobPart[], { type: contentType });
      chunks.length = 0;
      await cache.put(
        normalizedUrl,
        new Response(blob, {
          headers: { 'Content-Type': contentType, 'Content-Length': String(blob.size) },
        })
      );
      onProgress?.(100);
      notifyAudioCacheUpdated();
      return true;
    }

    chunks.length = 0;
    return false;
  } catch (err) {
    if (!signal?.aborted) {
      console.warn('Failed to cache audio offline:', err);
    }
    return false;
  }
}

export async function getCachedAudioUrl(url: string): Promise<string> {
  if (!url) return url;
  if (isFirestoreAudioUrl(url)) {
    return resolvePlayableFirestoreAudioUrl(url);
  }
  if (Capacitor.isNativePlatform()) {
    // Bundled local app assets already live inside the APK/IPA web bundle
    if (/^\/?audio\/recitations\//i.test(url)) {
      return url;
    }
    try {
      const path = getNativeFilePath(url);
      // CRITICAL: Filesystem.getUri() does NOT check existence — always stat() first!
      const stat = await Filesystem.stat({
        path,
        directory: Directory.Data,
      });
      if (!stat || Number(stat.size || 0) < 1024) {
        return url;
      }
      const uriRes = await Filesystem.getUri({
        path,
        directory: Directory.Data,
      });
      return Capacitor.convertFileSrc(uriRes.uri);
    } catch {
      return url;
    }
  }
  if (!('caches' in window)) return url;
  try {
    const normalizedUrl = url.trim();
    const cache = await caches.open(AUDIO_CACHE_NAME);
    const match = await cache.match(normalizedUrl);
    if (match) {
      const ctype = (match.headers.get('content-type') || '').toLowerCase();
      const blob = await match.blob();
      if (blob.size > 1024 && !ctype.includes('text/html') && !ctype.includes('application/json')) {
        return URL.createObjectURL(blob);
      }
      // Remove corrupt/empty cache entry and fall back to live URL
      await cache.delete(normalizedUrl).catch((err) => {
        console.warn('[audioCache] failed to delete corrupt cache entry:', err);
      });
    }
  } catch (err) {
    console.warn('[audioCache] cache lookup failed:', err instanceof Error ? err.message : String(err));
  }
  if (extractGoogleDriveFileId(url)) {
    const candidates = getGoogleDrivePlaybackCandidates(url);
    if (candidates.length > 0) return candidates[0];
  }
  return url;
}

export async function removeCachedAudio(url: string): Promise<void> {
  if (!url) return;
  if (isFirestoreAudioUrl(url)) {
    await removeCachedFirestoreAudioByUrl(url);
    notifyAudioCacheUpdated();
    return;
  }
  if (Capacitor.isNativePlatform()) {
    try {
      await Filesystem.deleteFile({
        path: getNativeFilePath(url),
        directory: Directory.Data,
      });
    } catch {
      // ignore
    }
    notifyAudioCacheUpdated();
    return;
  }
  if (!('caches' in window)) return;
  try {
    const cache = await caches.open(AUDIO_CACHE_NAME);
    await cache.delete(url.trim());
    notifyAudioCacheUpdated();
  } catch {
    // ignore
  }
}

export async function getCachedAudioList(urls: string[]): Promise<Record<string, boolean>> {
  const result: Record<string, boolean> = {};
  await Promise.all(
    urls.map(async (u) => {
      result[u] = await isAudioCached(u);
    })
  );
  return result;
}

export async function clearAllCachedAudio(): Promise<void> {
  await idbClearAllFirestoreAudio().catch((err) => {
    console.warn('[audioCache] idbClearAllFirestoreAudio failed:', err);
  });
  if (Capacitor.isNativePlatform()) {
    try {
      await Filesystem.rmdir({
        path: 'recitations',
        directory: Directory.Data,
        recursive: true,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!/not exist|ENOENT|not found/i.test(msg)) {
        console.warn('[audioCache] native rmdir failed:', msg);
      }
    }
    notifyAudioCacheUpdated();
    return;
  }
  if ('caches' in window) {
    await caches.delete(AUDIO_CACHE_NAME).catch((err) => {
      console.warn('[audioCache] caches.delete failed:', err);
    });
    notifyAudioCacheUpdated();
  }
}

export async function getCachedStorageBytes(): Promise<number> {
  const firestoreBytes = await getFirestoreAudioCachedBytes().catch(() => 0);
  if (Capacitor.isNativePlatform()) {
    try {
      const dir = await Filesystem.readdir({
        path: 'recitations',
        directory: Directory.Data,
      });
      return (
        firestoreBytes +
        dir.files.reduce((sum, entry) => sum + Number(entry.size || 0), 0)
      );
    } catch {
      return firestoreBytes;
    }
  }
  if ('caches' in window) {
    try {
      const cache = await caches.open(AUDIO_CACHE_NAME);
      const keys = await cache.keys();
      let total = firestoreBytes;
      for (const req of keys) {
        const res = await cache.match(req);
        if (res) {
          const len = Number(res.headers.get('content-length') || 0);
          if (len > 0) {
            total += len;
          } else {
            const blob = await res.blob().catch(() => null);
            if (blob) total += blob.size;
          }
        }
      }
      return total;
    } catch {
      return firestoreBytes;
    }
  }
  return firestoreBytes;
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export { getCacheKey };
