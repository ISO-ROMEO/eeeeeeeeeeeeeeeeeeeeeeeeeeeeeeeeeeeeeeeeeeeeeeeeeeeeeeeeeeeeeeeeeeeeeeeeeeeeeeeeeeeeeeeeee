/**
 * App-scoped local channel subscriptions.
 * Intentionally stored ONLY inside this app (never synced automatically with YouTube).
 */
export interface AppLocalSubscription {
  channelKey: string;
  name: string;
  kind: 'nasheed' | 'islamiyat' | 'reciter';
  subscribedAt: number;
}

const STORAGE_PREFIX = 'fareed_app_local_subs_v1_';

function storageKeyForUser(uid?: string | null): string {
  const safeUid = (uid || 'guest').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'guest';
  return `${STORAGE_PREFIX}${safeUid}`;
}

export function loadAppLocalSubscriptions(uid?: string | null): AppLocalSubscription[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKeyForUser(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is AppLocalSubscription =>
        Boolean(item && typeof item.channelKey === 'string' && typeof item.name === 'string')
    );
  } catch (err) {
    console.warn('[appSubscriptions] failed to load subscriptions:', err instanceof Error ? err.message : String(err));
    return [];
  }
}

export function isSubscribedLocally(channelKey: string, uid?: string | null): boolean {
  return loadAppLocalSubscriptions(uid).some((s) => s.channelKey === channelKey);
}

export function toggleAppLocalSubscription(
  item: Omit<AppLocalSubscription, 'subscribedAt'>,
  uid?: string | null
): { subscribed: boolean; list: AppLocalSubscription[] } {
  const current = loadAppLocalSubscriptions(uid);
  const exists = current.some((s) => s.channelKey === item.channelKey);
  const next = exists
    ? current.filter((s) => s.channelKey !== item.channelKey)
    : [{ ...item, subscribedAt: Date.now() }, ...current].slice(0, 200);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(storageKeyForUser(uid), JSON.stringify(next));
    } catch (err) {
      console.warn('[appSubscriptions] failed to persist subscriptions:', err instanceof Error ? err.message : String(err));
    }
  }
  return { subscribed: !exists, list: next };
}
