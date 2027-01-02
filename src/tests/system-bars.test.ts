import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  THEME_META_COLOR,
  getSystemBarPalette,
  type ResolvedSakinaTheme,
} from '../design/theme';
import {
  buildMainActivityJava,
  patchAndroidStyles,
} from '../../scripts/configure-android-release.mjs';

const root = process.cwd();

describe('System bars (status bar & navigation bar) identity sync', () => {
  it('matches both status bar and navigation bar to canvas with dark icons across all 5 light themes', () => {
    const themes: ResolvedSakinaTheme[] = ['rawda', 'raqq', 'fajr', 'sama', 'ward'];

    for (const theme of themes) {
      const palette = getSystemBarPalette(theme);
      expect(palette.statusBarColor).toBe(THEME_META_COLOR[theme]);
      expect(palette.navBarColor).toBe(THEME_META_COLOR[theme]);
      expect(palette.isDark).toBe(false);
    }
  });

  it('patches Android day and night styles.xml idempotently with matched bars and zero divider', () => {
    const sample = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
    </style>
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
    </style>
</resources>`;

    const light = patchAndroidStyles(sample, false);
    expect(light).toContain('<item name="android:statusBarColor">#EEF3EC</item>');
    expect(light).toContain('<item name="android:navigationBarColor">#EEF3EC</item>');
    expect(light).toContain('<item name="android:windowLightStatusBar">true</item>');
    expect(light).toContain('android:windowLightNavigationBar" tools:targetApi="27">true</item>');
    expect(light).toContain('android:navigationBarDividerColor" tools:targetApi="28">@android:color/transparent</item>');
    expect(light).toContain('android:enforceNavigationBarContrast" tools:targetApi="29">false</item>');

    expect(patchAndroidStyles(light, false)).toBe(light);
  });

  it('restores persisted system bars in MainActivity and guards API 24-25 navigation icons', () => {
    const mainJava = buildMainActivityJava();
    expect(mainJava).toContain('applyPersistedSystemBars();');
    expect(mainJava).toContain('onWindowFocusChanged(boolean hasFocus)');
    expect(mainJava).toContain('NativeAdhanPlugin.applyWindowSystemBars(');

    const pluginJava = fs.readFileSync(
      path.join(root, 'scripts/android-native/NativeAdhanPlugin.java'),
      'utf8'
    );
    expect(pluginJava).toContain('sys_bar_status_color');
    expect(pluginJava).toContain('sys_bar_nav_color');
    expect(pluginJava).toContain('sys_bar_is_dark');
    expect(pluginJava).toContain('Build.VERSION_CODES.O');
    expect(pluginJava).toContain('setNavigationBarDividerColor(Color.TRANSPARENT)');
    expect(pluginJava).toContain('FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS');
    expect(pluginJava).toContain('setStatusBarContrastEnforced(false)');
  });

  it('keeps CSS safe-area offsets honest and syncs PWA theme color to rawda (#EEF3EC)', () => {
    const tokens = fs.readFileSync(path.join(root, 'src/design/tokens.css'), 'utf8');
    expect(tokens).not.toContain('var(--safe-top) * 2');
    expect(tokens).not.toContain('var(--safe-bottom) * 1.5');
    expect(tokens).toContain('--canvas: #EEF3EC;');

    const viteCfg = fs.readFileSync(path.join(root, 'vite.config.ts'), 'utf8');
    expect(viteCfg).toContain("theme_color: '#EEF3EC'");
    expect(viteCfg).toContain("background_color: '#EEF3EC'");

    const iosScript = fs.readFileSync(path.join(root, 'scripts/configure-ios-audio.mjs'), 'utf8');
    expect(iosScript).toContain('UIViewControllerBasedStatusBarAppearance');
  });
});
