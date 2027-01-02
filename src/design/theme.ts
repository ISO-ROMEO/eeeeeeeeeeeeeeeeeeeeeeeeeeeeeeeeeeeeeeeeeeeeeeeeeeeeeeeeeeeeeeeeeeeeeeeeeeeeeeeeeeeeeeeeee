import type { ThemeId } from '../types';

export type SakinaThemeMode = 'rawda' | 'raqq' | 'fajr' | 'sama' | 'ward';

export type ResolvedSakinaTheme = SakinaThemeMode;

export interface ThemePalettePreview {
  id: SakinaThemeMode;
  label: string;
  description: string;
  canvas: string;
  surface: string;
  ink: string;
  ink2: string;
  primary: string;
  light: string;
  lightInk: string;
  line: string;
}

export const THEME_PALETTES: Record<SakinaThemeMode, ThemePalettePreview> = {
  rawda: {
    id: 'rawda',
    label: 'الروضة',
    description: 'الافتراضي — أخضر هادئ مريح للعين',
    canvas: '#EEF3EC',
    surface: '#FBFDF9',
    ink: '#10251C',
    ink2: '#3E5A4C',
    primary: '#0F6B4F',
    light: '#C08A2E',
    lightInk: '#7A5410',
    line: '#CBD9CC',
  },
  raqq: {
    id: 'raqq',
    label: 'الرَّقّ',
    description: 'ورق دافئ مستوحى من المصاحف العتيقة',
    canvas: '#F3EBDD',
    surface: '#FBF6EC',
    ink: '#2A1F14',
    ink2: '#5A4A38',
    primary: '#1F4E79',
    light: '#B4572E',
    lightInk: '#8A3B1C',
    line: '#D9CBB2',
  },
  fajr: {
    id: 'fajr',
    label: 'الفجر',
    description: 'سكينة السحر بنبرة بنفسجية ودفء الفجر',
    canvas: '#F2EEF6',
    surface: '#FCFAFF',
    ink: '#1E1830',
    ink2: '#4D4568',
    primary: '#4B3F8F',
    light: '#D9784E',
    lightInk: '#9C4A24',
    line: '#D6CCE4',
  },
  sama: {
    id: 'sama',
    label: 'السماء',
    description: 'صفاء سماوي منعش للقراءة النهارية',
    canvas: '#EAF3F6',
    surface: '#FAFDFE',
    ink: '#0C2430',
    ink2: '#34535F',
    primary: '#0B6780',
    light: '#C9971F',
    lightInk: '#7D5A06',
    line: '#C3D9E0',
  },
  ward: {
    id: 'ward',
    label: 'الورد',
    description: 'رقة وردية هادئة مع لمسة زيتونية',
    canvas: '#F8EEF0',
    surface: '#FFFAFB',
    ink: '#2E141C',
    ink2: '#5F3D47',
    primary: '#9A2F55',
    light: '#3F7D5A',
    lightInk: '#2C5C40',
    line: '#E3C7CF',
  },
};

export const SAKINA_THEME_OPTIONS: ThemePalettePreview[] = [
  THEME_PALETTES.rawda,
  THEME_PALETTES.raqq,
  THEME_PALETTES.fajr,
  THEME_PALETTES.sama,
  THEME_PALETTES.ward,
];

export const THEME_META_COLOR: Record<ResolvedSakinaTheme, string> = {
  rawda: '#EEF3EC',
  raqq: '#F3EBDD',
  fajr: '#F2EEF6',
  sama: '#EAF3F6',
  ward: '#F8EEF0',
};

export const THEME_SURFACE_COLOR: Record<ResolvedSakinaTheme, string> = {
  rawda: '#FBFDF9',
  raqq: '#FBF6EC',
  fajr: '#FCFAFF',
  sama: '#FAFDFE',
  ward: '#FFFAFB',
};

/**
 * Normalizes any current or legacy theme identifier to one of the 5 light themes.
 * Legacy dark/oled/sunset/system/emerald themes migrate automatically to `rawda`.
 * Legacy light/dawn_manuscript themes migrate to `raqq`.
 */
export function mapLegacyThemeToSakina(
  themeId: ThemeId | SakinaThemeMode | string | undefined
): SakinaThemeMode {
  switch (themeId) {
    case 'raqq':
    case 'light':
    case 'dawn_manuscript':
    case 'sakina_light':
      return 'raqq';
    case 'fajr':
      return 'fajr';
    case 'sama':
      return 'sama';
    case 'ward':
      return 'ward';
    case 'rawda':
    case 'emerald':
    case 'emerald_garden':
    case 'dark':
    case 'sakina_dark':
    case 'mihrab_night':
    case 'oled':
    case 'sakina_oled':
    case 'sunset':
    case 'sakina_sunset':
    case 'system':
    case 'living_horizon':
    default:
      return 'rawda';
  }
}

export function resolveThemeFromMode(
  mode: SakinaThemeMode | ThemeId | string
): ResolvedSakinaTheme {
  return mapLegacyThemeToSakina(mode);
}

export function isDarkResolvedTheme(_theme: ResolvedSakinaTheme): boolean {
  return false;
}

/**
 * System bars always match the active theme's `canvas` color with dark icons.
 */
export function getSystemBarPalette(
  resolved: ResolvedSakinaTheme
): { statusBarColor: string; navBarColor: string; isDark: boolean } {
  const canvasColor = THEME_META_COLOR[resolved] || THEME_META_COLOR.rawda;
  return {
    statusBarColor: canvasColor,
    navBarColor: canvasColor,
    isDark: false,
  };
}

function syncDocumentBarMeta(statusBarColor: string): void {
  if (typeof document === 'undefined') return;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', statusBarColor);
  }
  const appleStatusBar = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (appleStatusBar) {
    appleStatusBar.setAttribute('content', 'default');
  }
}

async function syncNativeSystemBars(resolved: ResolvedSakinaTheme): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const { Capacitor } = await import('@capacitor/core');
    if (!Capacitor.isNativePlatform()) return;
    const { statusBarColor, navBarColor } = getSystemBarPalette(resolved);

    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setOverlaysWebView({ overlay: true }).catch(() => {});
    await StatusBar.setBackgroundColor({ color: statusBarColor }).catch(() => {});
    // Capacitor Style.Light = dark icons for light background
    await StatusBar.setStyle({ style: Style.Light }).catch(() => {});

    const { syncNativeSystemBarsColor } = await import('../services/nativeAdhan');
    await syncNativeSystemBarsColor(statusBarColor, navBarColor, false);
  } catch {
    // Ignore when running outside native shell
  }
}

export function syncSystemBarsForRoute(
  mode: SakinaThemeMode | ThemeId | string,
  _isImmersiveDark?: boolean
): void {
  const resolved = resolveThemeFromMode(mode);
  const { statusBarColor } = getSystemBarPalette(resolved);
  syncDocumentBarMeta(statusBarColor);
  void syncNativeSystemBars(resolved);
}

export function applySakinaTheme(mode: SakinaThemeMode | ThemeId | string): ResolvedSakinaTheme {
  const resolved = resolveThemeFromMode(mode);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.setAttribute('data-theme', resolved);
    root.setAttribute('data-theme-mode', 'light');
    root.style.backgroundColor = THEME_META_COLOR[resolved];
    root.style.colorScheme = 'light';
  }
  const palette = getSystemBarPalette(resolved);
  syncDocumentBarMeta(palette.statusBarColor);
  void syncNativeSystemBars(resolved);
  if (typeof window !== 'undefined') {
    void import('../utils/dynamicAppIcon')
      .then(({ syncThemeAppIcon }) => syncThemeAppIcon(resolved))
      .catch(() => {});
  }
  return resolved;
}
