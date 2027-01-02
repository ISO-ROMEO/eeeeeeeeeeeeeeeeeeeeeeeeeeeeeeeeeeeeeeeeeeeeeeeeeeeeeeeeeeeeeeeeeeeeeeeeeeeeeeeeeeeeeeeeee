import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Share } from '@capacitor/share';

export type PlatformKind = 'capacitor-android' | 'capacitor-ios' | 'tauri' | 'web';

export function getPlatformKind(): PlatformKind {
  if (typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window) {
    return 'tauri';
  }
  if (Capacitor.isNativePlatform()) {
    return Capacitor.getPlatform() === 'ios' ? 'capacitor-ios' : 'capacitor-android';
  }
  return 'web';
}

export function isNativePlatform(): boolean {
  return getPlatformKind() !== 'web';
}

const PUBLIC_APP_URL = 'https://iso-romeo.github.io/FARIED-DOWNLOADER-APP/';

export function getShareableAppUrl(query?: string): string {
  const cleanQuery = query ? `?${query.replace(/^\?/, '')}` : '';
  if (typeof window !== 'undefined' && !isNativePlatform()) {
    const host = window.location.hostname.toLowerCase();
    const isLocalHost =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.endsWith('.localhost');
    if (!isLocalHost && /^https?:$/i.test(window.location.protocol)) {
      const basePath = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
      return `${window.location.origin}${basePath}${cleanQuery}`;
    }
  }
  return `${PUBLIC_APP_URL}${cleanQuery}`;
}

export async function triggerHaptic(
  kind: 'light' | 'medium' | 'heavy' = 'light',
  enabled = true
): Promise<void> {
  if (!enabled) return;
  try {
    if (Capacitor.isNativePlatform()) {
      const style =
        kind === 'heavy'
          ? ImpactStyle.Heavy
          : kind === 'medium'
            ? ImpactStyle.Medium
            : ImpactStyle.Light;
      await Haptics.impact({ style });
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(kind === 'heavy' ? 18 : kind === 'medium' ? 12 : 7);
    }
  } catch {
    // Ignore haptic errors on unsupported hardware
  }
}

export async function shareContent(params: {
  title: string;
  text: string;
  url?: string;
}): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (Capacitor.isNativePlatform()) {
      await Share.share({
        title: params.title,
        text: params.text,
        url: params.url,
        dialogTitle: params.title,
      });
      return 'shared';
    }
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({
        title: params.title,
        text: params.text,
        url: params.url,
      });
      return 'shared';
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(
        params.url ? `${params.text}\n${params.url}` : params.text
      );
      return 'copied';
    }
    return 'failed';
  } catch {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(
          params.url ? `${params.text}\n${params.url}` : params.text
        );
        return 'copied';
      } catch {
        return 'failed';
      }
    }
    return 'failed';
  }
}

export function isWifiConnectionAvailable(): boolean {
  if (typeof navigator === 'undefined') return true;
  const conn = (navigator as unknown as { connection?: { type?: string } }).connection;
  if (!conn || !conn.type) return true;
  return conn.type === 'wifi' || conn.type === 'ethernet';
}

export function registerNativeBackListener(onBack: () => boolean): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  let handlePromise = CapApp.addListener('backButton', ({ canGoBack }) => {
    const handled = onBack();
    if (!handled && !canGoBack) {
      CapApp.exitApp();
    }
  });

  return () => {
    handlePromise
      .then((h) => h.remove())
      .catch((err) => console.warn('[platform] Failed to remove backButton listener:', err));
  };
}

export function registerNativeAppUrlListener(onUrl: (url: string) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const win = window as unknown as { __PENDING_DEEP_LINK__?: string };
  if (typeof win.__PENDING_DEEP_LINK__ === 'string' && win.__PENDING_DEEP_LINK__) {
    const pending = win.__PENDING_DEEP_LINK__;
    delete win.__PENDING_DEEP_LINK__;
    onUrl(pending);
  }

  const onCustomDeepLink = (ev: Event) => {
    const detail = (ev as CustomEvent<string>).detail;
    if (typeof detail === 'string' && detail) {
      onUrl(detail);
    }
  };
  window.addEventListener('fareed:deep-link', onCustomDeepLink);

  if (!Capacitor.isNativePlatform()) {
    return () => {
      window.removeEventListener('fareed:deep-link', onCustomDeepLink);
    };
  }

  let active = true;
  CapApp.getLaunchUrl()
    .then((launch) => {
      if (active && launch?.url) {
        onUrl(launch.url);
      }
    })
    .catch((err) => console.warn('[platform] getLaunchUrl failed:', err));

  const handlePromise = CapApp.addListener('appUrlOpen', (event) => {
    if (active && event?.url) {
      onUrl(event.url);
    }
  });

  return () => {
    active = false;
    window.removeEventListener('fareed:deep-link', onCustomDeepLink);
    handlePromise
      .then((h) => h.remove())
      .catch((err) => console.warn('[platform] Failed to remove appUrlOpen listener:', err));
  };
}

export type MediaSessionOwner = 'primary' | 'external' | 'adhan';

let currentMediaSessionOwner: MediaSessionOwner | null = null;

const MEDIA_SESSION_ACTIONS: MediaSessionAction[] = [
  'play',
  'pause',
  'previoustrack',
  'nexttrack',
  'stop',
  'seekto',
  'seekbackward',
  'seekforward',
];

export function getMediaSessionOwner(): MediaSessionOwner | null {
  return currentMediaSessionOwner;
}

export function clearMediaSession(owner?: MediaSessionOwner): void {
  if (owner && currentMediaSessionOwner && currentMediaSessionOwner !== owner) {
    return;
  }
  currentMediaSessionOwner = null;
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = null;
    navigator.mediaSession.playbackState = 'none';
    for (const action of MEDIA_SESSION_ACTIONS) {
      try {
        navigator.mediaSession.setActionHandler(action, null);
      } catch {
        // ignore unsupported action on this platform
      }
    }
  } catch (err) {
    console.warn('[platform] clearMediaSession failed:', err);
  }
}

export function updateMediaSession(params: {
  owner?: MediaSessionOwner;
  title: string;
  artist: string;
  album: string;
  artworkUrl: string;
  isPlaying: boolean;
  durationSec: number;
  currentSec: number;
  playbackRate: number;
  onPlay: () => void;
  onPause: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onSeekTo?: (sec: number) => void;
  onStop?: () => void;
}): void {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
  const nextOwner: MediaSessionOwner = params.owner || 'primary';
  // Prevent background/idle primary effect from clobbering active adhan or external playback.
  if (
    nextOwner === 'primary' &&
    !params.isPlaying &&
    (currentMediaSessionOwner === 'adhan' || currentMediaSessionOwner === 'external')
  ) {
    return;
  }
  currentMediaSessionOwner = nextOwner;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: params.title,
      artist: params.artist,
      album: params.album,
      artwork: [
        { src: params.artworkUrl, sizes: '512x512', type: 'image/png' },
      ],
    });
    navigator.mediaSession.playbackState = params.isPlaying ? 'playing' : 'paused';
    navigator.mediaSession.setActionHandler('play', params.onPlay);
    navigator.mediaSession.setActionHandler('pause', params.onPause);
    navigator.mediaSession.setActionHandler('previoustrack', params.onPrev ?? null);
    navigator.mediaSession.setActionHandler('nexttrack', params.onNext ?? null);
    navigator.mediaSession.setActionHandler('stop', params.onStop ?? params.onPause);
    navigator.mediaSession.setActionHandler(
      'seekto',
      params.onSeekTo
        ? (details) => {
            if (details.seekTime !== undefined) params.onSeekTo?.(details.seekTime);
          }
        : null
    );
    navigator.mediaSession.setActionHandler(
      'seekbackward',
      params.onSeekTo
        ? (details) => {
            const offset = details.seekOffset || 10;
            params.onSeekTo?.(Math.max(0, (params.currentSec || 0) - offset));
          }
        : null
    );
    navigator.mediaSession.setActionHandler(
      'seekforward',
      params.onSeekTo
        ? (details) => {
            const offset = details.seekOffset || 10;
            const cap =
              params.durationSec > 0 ? params.durationSec : (params.currentSec || 0) + offset;
            params.onSeekTo?.(Math.min(cap, (params.currentSec || 0) + offset));
          }
        : null
    );
    if (
      typeof navigator.mediaSession.setPositionState === 'function' &&
      Number.isFinite(params.durationSec) &&
      params.durationSec > 0
    ) {
      navigator.mediaSession.setPositionState({
        duration: params.durationSec,
        playbackRate: params.playbackRate || 1,
        position: Math.min(params.durationSec, Math.max(0, params.currentSec || 0)),
      });
    }
  } catch (err) {
    console.warn('[platform] updateMediaSession failed:', err);
  }
}
