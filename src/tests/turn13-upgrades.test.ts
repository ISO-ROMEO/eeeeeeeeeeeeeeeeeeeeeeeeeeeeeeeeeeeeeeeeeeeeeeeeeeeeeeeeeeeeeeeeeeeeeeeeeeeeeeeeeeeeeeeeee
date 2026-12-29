import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildVersionedFilename } from '../services/appUpdateChecker';
import { buildDirectShareLinks } from '../utils/shareApp';
import { PRIMARY_NAV_ROUTES } from '../components/layout/BottomNav';

describe('Turn 13 upgrades', () => {
  it('buildVersionedFilename formats and sanitizes all platform keys', () => {
    expect(buildVersionedFilename('android', '1.3.2')).toBe('FareedHusseinQuran-v1.3.2.apk');
    expect(buildVersionedFilename('ios', 'v1.4.0')).toBe('FareedHusseinQuran-v1.4.0.ipa');
    expect(buildVersionedFilename('windows', '1.3.1')).toBe('FareedHusseinQuran-Setup-v1.3.1.exe');
    expect(buildVersionedFilename('macos', '1.3.1')).toBe('FareedHusseinQuran-v1.3.1.dmg');
    expect(buildVersionedFilename('linux', '1.3.1')).toBe('FareedHusseinQuran-v1.3.1.AppImage');
    expect(buildVersionedFilename('delta', '1.3.1-beta/1')).toBe('FareedHusseinQuran-delta-web-v1.3.1-beta1.zip');
  });

  it('buildDirectShareLinks returns encoded share targets for all 6 channels', () => {
    const links = buildDirectShareLinks({
      title: 'القارئ فريد حسين',
      message: 'استمع للقرآن الكريم بصوت خاشع',
      url: 'https://example.com/app?a=1&b=2',
    });
    expect(links.map((l) => l.id)).toEqual(['whatsapp', 'telegram', 'facebook', 'x', 'email', 'sms']);
    for (const link of links) {
      expect(link.href).toContain(encodeURIComponent('https://example.com/app?a=1&b=2'));
    }
    expect(links.find((l) => l.id === 'whatsapp')?.href.startsWith('https://wa.me/')).toBe(true);
    expect(links.find((l) => l.id === 'telegram')?.href.startsWith('https://t.me/share/url')).toBe(true);
    expect(links.find((l) => l.id === 'email')?.href.startsWith('mailto:')).toBe(true);
    expect(links.find((l) => l.id === 'sms')?.href.startsWith('sms:')).toBe(true);
  });

  it('BottomNav /more matches only /more routes and not sub-pages', () => {
    const more = PRIMARY_NAV_ROUTES.find((r) => r.to === '/more');
    expect(more).toBeDefined();
    expect(more!.match('/more')).toBe(true);
    expect(more!.match('/more/settings')).toBe(true);
    for (const subPath of [
      '/islamiyat',
      '/duas',
      '/tasbeeh',
      '/settings',
      '/reciters',
      '/nasheeds',
      '/about',
      '/studio',
      '/owner',
    ]) {
      expect(more!.match(subPath), `expected /more not to match ${subPath}`).toBe(false);
    }
  });

  it('download.html keeps zero visible GitHub mentions and includes versioned filenames & proxy', () => {
    const html = fs.readFileSync(path.resolve('public/download.html'), 'utf8');
    const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8'));
    const ver = String(pkg.version || '2.0.0').replace(/^v/i, '');
    expect(html).not.toMatch(/github/i);
    expect(html).not.toMatch(/جيت\s*ه[ا]?ب/);
    expect(html).toContain('/api/app-update/latest');
    expect(html).toContain(`FareedHusseinQuran-v${ver}.apk`);
    expect(html).toContain(`FareedHusseinQuran-Setup-v${ver}.exe`);
    expect(html).toContain('__BUILD_TIMESTAMP__');
  });

  it('DeltaUpdatePlugin.java reports opened status and uses versioned APK filename', () => {
    const java = fs.readFileSync(path.resolve('scripts/android-native/DeltaUpdatePlugin.java'), 'utf8');
    expect(java).toContain('openInstallPermissionSettings');
    expect(java).toContain('"opened"');
    expect(java).toContain('FareedHusseinQuran-v');
    expect(java).toContain('ACTION_SECURITY_SETTINGS');
  });

  it('GitHub Actions workflows include bundled google-services fallback and retry upload logic', () => {
    const androidWf = fs.readFileSync(path.resolve('.github/workflows/android.yml'), 'utf8');
    const releaseWf = fs.readFileSync(path.resolve('.github/workflows/release.yml'), 'utf8');
    const publishScript = fs.readFileSync(path.resolve('scripts/publish-release-asset.mjs'), 'utf8');
    expect(androidWf).toContain('native-config/google-services.json');
    expect(releaseWf).toContain('native-config/google-services.json');
    expect(releaseWf).toContain('scripts/publish-release-asset.mjs');
    expect(publishScript).toContain('fetchWithRetry');
    expect(publishScript).toContain('already_exists');
  });

  it('server.ts exposes update proxy routes with strict HTTPS host allowlist', () => {
    const server = fs.readFileSync(path.resolve('server.ts'), 'utf8');
    expect(server).toContain("'/api/app-update/latest'");
    expect(server).toContain("'/api/app-update/download/:platform'");
    expect(server).toContain('ALLOWED_RELEASE_HOSTS');
    expect(server).toContain('X-Content-Type-Options');
    expect(server).toContain('Content-Disposition');
  });
});
