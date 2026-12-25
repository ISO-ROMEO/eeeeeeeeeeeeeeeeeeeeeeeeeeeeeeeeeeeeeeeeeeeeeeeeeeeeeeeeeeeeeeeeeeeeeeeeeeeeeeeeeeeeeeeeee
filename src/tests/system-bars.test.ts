import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  IMMERSIVE_DARK_BAR_COLOR,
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
  it('matches both status bar and navigation bar seamlessly to canvas across all 5 themes', () => {
    const cases: Array<[ResolvedSakinaTheme, boolean]> = [
      ['sakina_light', false],
      ['sakina_dark', true],
      ['sakina_oled', true],
      ['sakina_sunset', true],
      ['emerald_garden', false],
    ];

    for (const [theme, expectedDark] of cases) {
      const palette = getSystemBarPalette(theme, false);
      expect(palette.statusBarColor).toBe(THEME_META_COLOR[theme]);
      expect(palette.navBarColor).toBe(THEME_META_COLOR[theme]);
      expect(palette.isDark).toBe(expectedDark);
    }
  });

  it('switches both bars to dark sanctuary palette with light icons on immersive dark routes', () => {
    const palette = getSystemBarPalette('sakina_light', true);
    expect(palette.statusBarColor).toBe(IMMERSIVE_DARK_BAR_COLOR);
    expect(palette.navBarColor).toBe(IMMERSIVE_DARK_BAR_COLOR);
    expect(palette.isDark).toBe(true);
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
    expect(light).toContain('<item name="android:statusBarColor">#F8F5EE</item>');
    expect(light).toContain('<item name="android:navigationBarColor">#F8F5EE</item>');
    expect(light).toContain('<item name="android:windowLightStatusBar">true</item>');
    expect(light).toContain('android:windowLightNavigationBar" tools:targetApi="27">true</item>');
    expect(light).toContain('android:navigationBarDividerColor" tools:targetApi="28">@android:color/transparent</item>');
    expect(light).toContain('android:enforceNavigationBarContrast" tools:targetApi="29">false</item>');

    // Idempotency check
    expect(patchAndroidStyles(light, false)).toBe(light);

    const night = patchAndroidStyles('', true);
    expect(night).toContain('<item name="android:statusBarColor">#111412</item>');
    expect(night).toContain('<item name="android:navigationBarColor">#111412</item>');
    expect(night).toContain('<item name="android:windowLightStatusBar">false</item>');
  });

  it('restores persisted system bars in MainActivity and guards API 24-25 navigation icons', () => {
    const mainJava = buildMainActivityJava();
    expect(mainJava).toContain('applyPersistedSystemBars();');
    expect(mainJava).toContain('onWindowFocusChanged(boolean hasFocus)');
    expect(mainJava).toContain('NativeAdhanPlugin.applyWindowSystemBars(');
    expect(mainJava).toContain('Configuration.UI_MODE_NIGHT_MASK');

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

  it('keeps CSS safe-area offsets honest (no inflated multipliers) and syncs PWA/iOS config', () => {
    const tokens = fs.readFileSync(path.join(root, 'src/design/tokens.css'), 'utf8');
    expect(tokens).not.toContain('var(--safe-top) * 2');
    expect(tokens).not.toContain('var(--safe-bottom) * 1.5');
    expect(tokens).toContain('--sanctuary-bar: #05100D;');

    const viteCfg = fs.readFileSync(path.join(root, 'vite.config.ts'), 'utf8');
    expect(viteCfg).toContain("theme_color: '#F8F5EE'");
    expect(viteCfg).toContain("background_color: '#F8F5EE'");

    const iosScript = fs.readFileSync(path.join(root, 'scripts/configure-ios-audio.mjs'), 'utf8');
    expect(iosScript).toContain('UIViewControllerBasedStatusBarAppearance');
  });
});
