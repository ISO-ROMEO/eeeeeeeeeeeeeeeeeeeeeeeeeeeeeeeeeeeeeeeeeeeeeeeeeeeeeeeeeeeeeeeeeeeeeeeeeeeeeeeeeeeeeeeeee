import React from 'react';

const CHUNK_RELOAD_KEY = 'fareed_chunk_reload_guard_v1';
const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

export function isChunkLoadError(err: unknown): boolean {
  const msg =
    err instanceof Error
      ? `${err.name}: ${err.message}`
      : typeof err === 'string'
        ? err
        : String((err as { message?: unknown })?.message || '');
  return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Loading chunk [\w-]+ failed|ChunkLoadError|Unable to preload CSS/i.test(
    msg
  );
}

function tryGuardedReloadOnce(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  try {
    const raw = window.sessionStorage.getItem(CHUNK_RELOAD_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { path?: string; at?: number };
      const samePath = parsed?.path === window.location.pathname;
      const recent = typeof parsed?.at === 'number' && Date.now() - parsed.at < CHUNK_RELOAD_COOLDOWN_MS;
      if (samePath && recent) {
        return false;
      }
    }
    window.sessionStorage.setItem(
      CHUNK_RELOAD_KEY,
      JSON.stringify({ path: window.location.pathname, at: Date.now() })
    );
    window.location.reload();
    return true;
  } catch (err) {
    console.warn('[lazyWithRetry] Failed to check/set chunk reload guard:', err);
    return false;
  }
}

export function clearChunkReloadGuard(): void {
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
    }
  } catch (err) {
    console.warn('[lazyWithRetry] Failed to clear chunk reload guard:', err);
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Wraps `React.lazy()` so transient network blips or stale module URLs after a
 * server restart / deployment automatically retry and recover with one guarded reload
 * instead of crashing into the error boundary.
 */
export function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
  retries = 2
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        const mod = await factory();
        clearChunkReloadGuard();
        return mod;
      } catch (err) {
        lastError = err;
        if (attempt < retries && isChunkLoadError(err)) {
          await delay(250 * (attempt + 1));
          continue;
        }
        break;
      }
    }
    if (isChunkLoadError(lastError) && tryGuardedReloadOnce()) {
      // Hold suspense cleanly while the browser reloads the fresh app bundle.
      return new Promise<{ default: T }>(() => {});
    }
    throw lastError;
  });
}
