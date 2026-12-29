import { useEffect, useState } from 'react';
import {
  THEME_META_COLOR,
  resolveThemeFromMode,
  type ResolvedSakinaTheme,
  type SakinaThemeMode,
} from '../design/theme';
import type { ThemeId } from '../types';

export interface ThemeIconSpec {
  key: 'light' | 'dark' | 'oled' | 'sunset' | 'emerald';
  webp512: string;
  png192: string;
}

const THEME_ICON_MAP: Record<ResolvedSakinaTheme, ThemeIconSpec> = {
  sakina_light: {
    key: 'light',
    webp512: 'assets/icons/app-icon-light-512.webp',
    png192: 'assets/icons/app-icon-light-192.png',
  },
  sakina_dark: {
    key: 'dark',
    webp512: 'assets/icons/app-icon-dark-512.webp',
    png192: 'assets/icons/app-icon-dark-192.png',
  },
  sakina_oled: {
    key: 'oled',
    webp512: 'assets/icons/app-icon-oled-512.webp',
    png192: 'assets/icons/app-icon-oled-192.png',
  },
  sakina_sunset: {
    key: 'sunset',
    webp512: 'assets/icons/app-icon-sunset-512.webp',
    png192: 'assets/icons/app-icon-sunset-192.png',
  },
  emerald_garden: {
    key: 'emerald',
    webp512: 'assets/icons/app-icon-emerald-512.webp',
    png192: 'assets/icons/app-icon-emerald-192.png',
  },
};

let activeManifestBlobUrl: string | null = null;
let lastSyncedThemeKey: ResolvedSakinaTheme | null = null;

function getBaseUrl(): string {
  try {
    return import.meta.env.BASE_URL || '/';
  } catch {
    return '/';
  }
}

function isUsableIconUrl(url?: string | null): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  return /^(https?:\/\/|data:image\/|\/|\.\/)/i.test(trimmed);
}

function resolveAbsoluteIconUrl(url: string): string {
  if (/^(https?:\/\/|data:image\/)/i.test(url)) return url;
  if (typeof window === 'undefined') return url;
  try {
    return new URL(url, window.location.origin).href;
  } catch {
    return url;
  }
}

export function getActiveResolvedTheme(): ResolvedSakinaTheme {
  if (typeof document === 'undefined') return 'sakina_dark';
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr && attr in THEME_ICON_MAP) {
    return attr as ResolvedSakinaTheme;
  }
  const prefersDark =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  return prefersDark ? 'sakina_dark' : 'emerald_garden';
}

/**
 * Returns the crisp high-resolution reciter app icon URL matching the given theme.
 */
export function getThemeAppIcon(
  theme?: ResolvedSakinaTheme | SakinaThemeMode | ThemeId | string | null,
  preferPng = false
): string {
  const resolved = theme ? resolveThemeFromMode(theme) : getActiveResolvedTheme();
  const spec = THEME_ICON_MAP[resolved] || THEME_ICON_MAP.sakina_dark;
  const base = getBaseUrl();
  return `${base}${preferPng ? spec.png192 : spec.webp512}`;
}

/**
 * React hook that stays synced with the active resolved app theme in real time
 * (reacts to user theme picks and OS light/dark changes in `system` mode).
 */
export function useActiveResolvedTheme(): ResolvedSakinaTheme {
  const [resolved, setResolved] = useState<ResolvedSakinaTheme>(() => getActiveResolvedTheme());

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const sync = () => {
      const next = getActiveResolvedTheme();
      setResolved((prev) => (prev === next ? prev : next));
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-theme-mode'],
    });
    return () => observer.disconnect();
  }, []);

  return resolved;
}

function updateIconLink(selector: string, href: string, type: string, sizes?: string): void {
  if (typeof document === 'undefined') return;
  let link = document.querySelector<HTMLLinkElement>(selector);
  if (!link) {
    link = document.createElement('link');
    if (selector.includes('apple-touch-icon')) {
      link.rel = 'apple-touch-icon';
    } else {
      link.rel = 'icon';
    }
    if (sizes) link.sizes = sizes;
    document.head.appendChild(link);
  }
  link.type = type;
  link.href = href;
}

function syncDynamicManifest(resolved: ResolvedSakinaTheme, appName: string): void {
  if (typeof document === 'undefined' || typeof window === 'undefined' || typeof Blob === 'undefined') {
    return;
  }
  try {
    const spec = THEME_ICON_MAP[resolved] || THEME_ICON_MAP.sakina_dark;
    const base = getBaseUrl();
    const icon192 = resolveAbsoluteIconUrl(`${base}${spec.png192}`);
    const icon512 = resolveAbsoluteIconUrl(`${base}${spec.webp512}`);
    const bgColor = THEME_META_COLOR[resolved] || '#0D1110';

    const manifest = {
      name: appName,
      short_name: 'فريد حسين',
      lang: 'ar',
      dir: 'rtl',
      start_url: resolveAbsoluteIconUrl(base),
      display: 'standalone',
      background_color: bgColor,
      theme_color: bgColor,
      icons: [
        { src: icon192, sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: icon512, sizes: '512x512', type: 'image/webp', purpose: 'any maskable' },
      ],
    };

    const nextBlob = new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' });
    const nextUrl = URL.createObjectURL(nextBlob);

    let manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    if (!manifestLink) {
      manifestLink = document.createElement('link');
      manifestLink.rel = 'manifest';
      document.head.appendChild(manifestLink);
    }
    const prevUrl = activeManifestBlobUrl;
    activeManifestBlobUrl = nextUrl;
    manifestLink.href = nextUrl;
    if (prevUrl) {
      URL.revokeObjectURL(prevUrl);
    }
  } catch (err) {
    console.warn('[dynamicAppIcon] Failed to sync dynamic manifest:', err);
  }
}

/**
 * Automatically updates browser favicon, apple-touch-icon, OG image, and PWA manifest
 * to match the active theme so the app icon transforms with the selected appearance.
 */
export function syncThemeAppIcon(
  theme?: ResolvedSakinaTheme | SakinaThemeMode | ThemeId | string,
  appName = 'القارئ فريد حسين'
): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const resolved = theme ? resolveThemeFromMode(theme) : getActiveResolvedTheme();
  if (lastSyncedThemeKey === resolved) return;
  lastSyncedThemeKey = resolved;

  const spec = THEME_ICON_MAP[resolved] || THEME_ICON_MAP.sakina_dark;
  const base = getBaseUrl();
  const absPng = resolveAbsoluteIconUrl(`${base}${spec.png192}`);
  const absWebp = resolveAbsoluteIconUrl(`${base}${spec.webp512}`);

  updateIconLink('link[rel="icon"][sizes="192x192"]', absPng, 'image/png', '192x192');
  updateIconLink('link[rel="icon"]:not([sizes="192x192"])', absPng, 'image/png', '48x48');
  updateIconLink('link[rel="apple-touch-icon"]', absPng, 'image/png');

  const ogImg = document.querySelector<HTMLMetaElement>('meta[property="og:image"]');
  if (ogImg) ogImg.content = absWebp;

  syncDynamicManifest(resolved, appName);
}

/**
 * Syncs favicon/touch icon with either the active theme icon (default) or an explicit
 * custom uploaded icon when `forceCustomIcon` is enabled.
 */
export function syncDynamicAppIcon(
  avatarUrl?: string | null,
  appName = 'القارئ فريد حسين',
  forceCustomIcon = false,
  theme?: ResolvedSakinaTheme | SakinaThemeMode | ThemeId | string
): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  if (!forceCustomIcon || !isUsableIconUrl(avatarUrl)) {
    syncThemeAppIcon(theme, appName);
    return;
  }

  const absUrl = resolveAbsoluteIconUrl(avatarUrl);
  const iconType = absUrl.startsWith('data:image/png') || /\.png(\?|$)/i.test(absUrl)
    ? 'image/png'
    : absUrl.startsWith('data:image/jpeg') || /\.(jpe?g)(\?|$)/i.test(absUrl)
      ? 'image/jpeg'
      : 'image/webp';

  const ogImg = document.querySelector<HTMLMetaElement>('meta[property="og:image"]');
  if (ogImg) ogImg.content = absUrl;

  updateIconLink('link[rel="icon"][sizes="192x192"]', absUrl, iconType, '192x192');
  updateIconLink('link[rel="apple-touch-icon"]', absUrl, iconType);
}
