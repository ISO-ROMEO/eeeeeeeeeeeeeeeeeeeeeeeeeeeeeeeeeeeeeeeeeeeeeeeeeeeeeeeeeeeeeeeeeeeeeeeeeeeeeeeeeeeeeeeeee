import { describe, expect, it, beforeEach, vi } from 'vitest';
import {
  isDarkResolvedTheme,
  mapLegacyThemeToSakina,
  resolveThemeFromMode,
} from '../design/theme';
import { loadSettings, saveSettings } from '../services/settingsStore';
import { useUserDataStore } from '../stores/userDataStore';
import { useUiStore } from '../stores/uiStore';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

describe('Sakina theme system and stores', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
  });

  it('maps legacy themes cleanly to the 5 light modes', () => {
    expect(mapLegacyThemeToSakina('dawn_manuscript')).toBe('raqq');
    expect(mapLegacyThemeToSakina('light')).toBe('raqq');
    expect(mapLegacyThemeToSakina('mihrab_night')).toBe('rawda');
    expect(mapLegacyThemeToSakina('dark')).toBe('rawda');
    expect(mapLegacyThemeToSakina('living_horizon')).toBe('rawda');
    expect(mapLegacyThemeToSakina('system')).toBe('rawda');
    expect(mapLegacyThemeToSakina('emerald_garden')).toBe('rawda');
    expect(mapLegacyThemeToSakina('oled')).toBe('rawda');
    expect(mapLegacyThemeToSakina('sunset')).toBe('rawda');
    expect(mapLegacyThemeToSakina('fajr')).toBe('fajr');
    expect(mapLegacyThemeToSakina('sama')).toBe('sama');
    expect(mapLegacyThemeToSakina('ward')).toBe('ward');
  });

  it('resolves all 5 modes as light themes', () => {
    expect(resolveThemeFromMode('rawda')).toBe('rawda');
    expect(resolveThemeFromMode('raqq')).toBe('raqq');
    expect(resolveThemeFromMode('fajr')).toBe('fajr');
    expect(resolveThemeFromMode('sama')).toBe('sama');
    expect(resolveThemeFromMode('ward')).toBe('ward');
    expect(isDarkResolvedTheme('rawda')).toBe(false);
    expect(isDarkResolvedTheme('raqq')).toBe(false);
    expect(isDarkResolvedTheme('fajr')).toBe(false);
    expect(isDarkResolvedTheme('sama')).toBe(false);
    expect(isDarkResolvedTheme('ward')).toBe(false);
  });

  it('migrates legacy v1 localStorage settings cleanly to rawda', () => {
    localStorage.setItem('fareed_theme', 'mihrab_night');
    localStorage.setItem('fareed_font_size', '1.25');
    localStorage.setItem('fareed_reading_mode', 'ayah');
    const loaded = loadSettings();
    expect(loaded.theme).toBe('rawda');
    expect(loaded.fontSizeScale).toBe(1.25);
    expect(loaded.readingMode).toBe('ayah');

    const saved = saveSettings({ ...loaded, theme: 'fajr' });
    expect(saved.theme).toBe('fajr');
  });

  it('manages bookmarks, favorites, and toasts in Zustand stores', () => {
    const userStore = useUserDataStore.getState();
    userStore.toggleFavorite(36);
    expect(useUserDataStore.getState().favorites).toContain(36);

    userStore.addBookmark({ surahNumber: 2, ayahNumber: 255, surahName: 'البقرة' });
    expect(useUserDataStore.getState().bookmarks.length).toBe(1);
    const id = useUserDataStore.getState().bookmarks[0].id;
    userStore.removeBookmark(id);
    expect(useUserDataStore.getState().bookmarks.length).toBe(0);

    const uiStore = useUiStore.getState();
    uiStore.showToast('تم الحفظ', 'success', 0);
    expect(useUiStore.getState().toasts.length).toBe(1);
    const toastId = useUiStore.getState().toasts[0].id;
    uiStore.dismissToast(toastId);
    expect(useUiStore.getState().toasts.length).toBe(0);
  });
});
