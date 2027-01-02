import { useEffect, useState } from 'react';
import {
  THEME_META_COLOR,
  resolveThemeFromMode,
  type ResolvedSakinaTheme,
  type SakinaThemeMode,
} from '../design/theme';
import type { ThemeId } from '../types';

export interface ThemeIconSpec {
  key: SakinaThemeMode;
  svg: string;
}

const APP_ICON_SVG = 'icon.svg';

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
  if (typeof document === 'undefined') return 'rawda';
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr && attr in THEME_META_COLOR) {
    return attr as ResolvedSakinaTheme;
  }
  return 'rawda';
}

/**
 * Returns the app's vector Mihrab icon URL.
 */
export function getThemeAppIcon(
  _theme?: ResolvedSakinaTheme | SakinaThemeMode | ThemeId | string | null,
  _preferPng = false
): string {
  return `${getBaseUrl()}${APP_ICON_SVG}`;
}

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
    link.rel = selector.includes('apple-touch-icon') ? 'apple-touch-icon' : 'icon';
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
    const base = getBaseUrl();
    const svgIcon = resolveAbsoluteIconUrl(`${base}${APP_ICON_SVG}`);
    const bgColor = THEME_META_COLOR[resolved] || '#EEF3EC';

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
        { src: svgIcon, sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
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
  } catch {
    // Ignore manifest blob errors
  }
}

export function syncThemeAppIcon(
  theme?: ResolvedSakinaTheme | SakinaThemeMode | ThemeId | string,
  appName = 'القارئ فريد حسين'
): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const resolved = theme ? resolveThemeFromMode(theme) : getActiveResolvedTheme();
  if (lastSyncedThemeKey === resolved) return;
  lastSyncedThemeKey = resolved;

  const absSvg = resolveAbsoluteIconUrl(`${getBaseUrl()}${APP_ICON_SVG}`);
  updateIconLink('link[rel="icon"]', absSvg, 'image/svg+xml', 'any');
  syncDynamicManifest(resolved, appName);
}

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
  updateIconLink('link[rel="icon"]', absUrl, iconType, 'any');
}
