import type { ThemeId } from '../types';

export type SakinaThemeMode = 'system' | 'light' | 'dark' | 'oled' | 'sunset' | 'emerald';

export type ResolvedSakinaTheme =
  | 'sakina_light'
  | 'sakina_dark'
  | 'sakina_oled'
  | 'sakina_sunset'
  | 'emerald_garden';

export const SAKINA_THEME_OPTIONS: Array<{
  id: SakinaThemeMode;
  label: string;
  description: string;
}> = [
  { id: 'emerald', label: 'روضة', description: 'المظهر الرئيسي — أوراق زمردية ناعمة ومريحة' },
  { id: 'system', label: 'تلقائي', description: 'يتبع مظهر النظام تلقائيًا' },
  { id: 'light', label: 'نهاري', description: 'رق دافئ مريح للقراءة الطويلة' },
  { id: 'dark', label: 'ليلي', description: 'حبر داكن هادئ للإضاءة الخافتة' },
  { id: 'oled', label: 'داكن OLED', description: 'أسود خالص لتوفير البطارية ليلاً' },
  { id: 'sunset', label: 'غسق', description: 'دفء الشفق الهادئ قبل العشاء' },
];

export const THEME_META_COLOR: Record<ResolvedSakinaTheme, string> = {
  sakina_light: '#EDE7DA',
  sakina_dark: '#0D1110',
  sakina_oled: '#000000',
  sakina_sunset: '#160F12',
  emerald_garden: '#E4ECE5',
};

export const THEME_SURFACE_COLOR: Record<ResolvedSakinaTheme, string> = {
  sakina_light: '#FFFFFF',
  sakina_dark: '#1A2220',
  sakina_oled: '#141917',
  sakina_sunset: '#281B20',
  emerald_garden: '#FFFFFF',
};

export function mapLegacyThemeToSakina(
  themeId: ThemeId | SakinaThemeMode | string | undefined
): SakinaThemeMode {
  switch (themeId) {
    case 'mihrab_night':
    case 'dark':
    case 'sakina_dark':
      return 'dark';
    case 'sakina_oled':
    case 'oled':
      return 'oled';
    case 'sakina_sunset':
    case 'sunset':
      return 'sunset';
    case 'emerald_garden':
    case 'emerald':
      return 'emerald';
    case 'living_horizon':
    case 'system':
      return 'system';
    case 'dawn_manuscript':
    case 'light':
    case 'sakina_light':
      return 'light';
    default:
      return 'emerald';
  }
}

export function resolveThemeFromMode(
  mode: SakinaThemeMode | ThemeId | string,
  prefersDark?: boolean
): ResolvedSakinaTheme {
  const normalized = mapLegacyThemeToSakina(mode);
  if (normalized === 'dark') return 'sakina_dark';
  if (normalized === 'oled') return 'sakina_oled';
  if (normalized === 'sunset') return 'sakina_sunset';
  if (normalized === 'emerald') return 'emerald_garden';
  if (normalized === 'system') {
    const sysDark =
      prefersDark ??
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-color-scheme: dark)').matches);
    return sysDark ? 'sakina_dark' : 'emerald_garden';
  }
  if (normalized === 'light') return 'sakina_light';
  return 'emerald_garden';
}

export function isDarkResolvedTheme(theme: ResolvedSakinaTheme): boolean {
  return theme === 'sakina_dark' || theme === 'sakina_oled' || theme === 'sakina_sunset';
}

export const IMMERSIVE_DARK_BAR_COLOR = '#05100D';

export function getSystemBarPalette(
  resolved: ResolvedSakinaTheme,
  isImmersiveDark = false
): { statusBarColor: string; navBarColor: string; isDark: boolean } {
  if (isImmersiveDark) {
    return {
      statusBarColor: IMMERSIVE_DARK_BAR_COLOR,
      navBarColor: IMMERSIVE_DARK_BAR_COLOR,
      isDark: true,
    };
  }
  const canvasColor = THEME_META_COLOR[resolved];
  return {
    statusBarColor: canvasColor,
    navBarColor: canvasColor,
    isDark: isDarkResolvedTheme(resolved),
  };
}

let activeImmersiveDark = false;

function syncDocumentBarMeta(statusBarColor: string, isDark: boolean): void {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', statusBarColor);
  }
  const appleStatusBar = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (appleStatusBar) {
    appleStatusBar.setAttribute('content', isDark ? 'black-translucent' : 'default');
  }
}

async function syncNativeSystemBars(
  resolved: ResolvedSakinaTheme,
  isImmersiveDark = activeImmersiveDark
): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const { Capacitor } = await import('@capacitor/core');
    if (!Capacitor.isNativePlatform()) return;
    const { statusBarColor, navBarColor, isDark } = getSystemBarPalette(resolved, isImmersiveDark);

    const { StatusBar, Style } = await import('@capacitor/status-bar');
    // overlaysWebView: true keeps layout consistent on Android 15+ edge-to-edge & iOS
    await StatusBar.setOverlaysWebView({ overlay: true }).catch(() => {});
    await StatusBar.setBackgroundColor({ color: statusBarColor }).catch(() => {});
    // In Capacitor: Style.Dark = light (white) icons for dark bg; Style.Light = dark icons for light bg
    await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => {});

    const { syncNativeSystemBarsColor } = await import('../services/nativeAdhan');
    await syncNativeSystemBarsColor(statusBarColor, navBarColor, isDark);
  } catch {
    // Ignore when running outside native shell
  }
}

export function syncSystemBarsForRoute(
  mode: SakinaThemeMode | ThemeId | string,
  isImmersiveDark: boolean
): void {
  activeImmersiveDark = isImmersiveDark;
  const resolved = resolveThemeFromMode(mode);
  const { statusBarColor, isDark } = getSystemBarPalette(resolved, isImmersiveDark);
  syncDocumentBarMeta(statusBarColor, isDark);
  void syncNativeSystemBars(resolved, isImmersiveDark);
}

export function applySakinaTheme(mode: SakinaThemeMode | ThemeId | string): ResolvedSakinaTheme {
  const resolved = resolveThemeFromMode(mode);
  const isDark = isDarkResolvedTheme(resolved);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.setAttribute('data-theme', resolved);
    root.setAttribute('data-theme-mode', isDark ? 'dark' : 'light');
    root.style.backgroundColor = THEME_META_COLOR[resolved];
    root.style.colorScheme = isDark ? 'dark' : 'light';
  }
  const palette = getSystemBarPalette(resolved, activeImmersiveDark);
  syncDocumentBarMeta(palette.statusBarColor, palette.isDark);
  void syncNativeSystemBars(resolved, activeImmersiveDark);
  if (typeof window !== 'undefined') {
    void import('../utils/dynamicAppIcon')
      .then(({ syncThemeAppIcon }) => syncThemeAppIcon(resolved))
      .catch(() => {});
  }
  return resolved;
}
