import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  applyVersionToWorkspace,
  normalizeReleaseVersion,
  patchCargoTomlVersion,
  patchDownloadHtmlVersion,
  versionToCode,
} from '../../scripts/set-version.mjs';
import { buildUpdateManifest } from '../../scripts/build-update-pack.mjs';
import { isAssetForVersion } from '../../scripts/publish-release-asset.mjs';
import {
  compareSemver,
  evaluateAppUpdate,
  evaluateFirebaseAppUpdate,
  fetchDirectReleaseFromApi,
  parseAssetSha256Digest,
} from '../services/appUpdateChecker';

const root = process.cwd();

describe('Unified release version control, versioned installers & update checks', () => {
  it('normalizes release versions and rejects invalid semver strings', () => {
    expect(normalizeReleaseVersion('v2.3.4')).toBe('2.3.4');
    expect(normalizeReleaseVersion('refs/tags/v2.3.4-beta.1')).toBe('2.3.4-beta.1');
    expect(() => normalizeReleaseVersion('latest')).toThrow();
    expect(versionToCode('2.1.3', {})).toBe(2103);
    expect(versionToCode('2.1.3', { GITHUB_RUN_NUMBER: '15' })).toBe(2015);
    expect(versionToCode('2.1.3', { ANDROID_VERSION_CODE: '2999' })).toBe(2999);
  });

  it('syncs package.json, tauri.conf.json, Cargo.toml, and download.html from a single version command', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fh-ver-'));
    try {
      fs.mkdirSync(path.join(tmp, 'src-tauri'), { recursive: true });
      fs.mkdirSync(path.join(tmp, 'public'), { recursive: true });
      fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ name: 'app', version: '2.0.0' }));
      fs.writeFileSync(path.join(tmp, 'src-tauri/tauri.conf.json'), JSON.stringify({ version: '2.0.0' }));
      fs.writeFileSync(
        path.join(tmp, 'src-tauri/Cargo.toml'),
        '[package]\nname = "app"\nversion = "2.0.0"\nedition = "2021"\n'
      );
      fs.writeFileSync(
        path.join(tmp, 'public/download.html'),
        "var currentVersion = '2.0.0';\nvar MIN_RELEASE_VERSION = '2.0.0';\n<span id=\"heroVersion\">2.0.0</span><span id=\"metaVersion\">v2.0.0</span><span id=\"footerVersion\">2.0.0</span>\nFareedHusseinQuran-v2.0.0.apk\nFareedHusseinQuran-Setup-v2.0.0.exe\n"
      );

      const res = applyVersionToWorkspace({ rootDir: tmp, version: 'v2.4.1' });
      expect(res.version).toBe('2.4.1');
      expect(res.tag).toBe('v2.4.1');
      expect(JSON.parse(fs.readFileSync(path.join(tmp, 'package.json'), 'utf8')).version).toBe('2.4.1');
      expect(JSON.parse(fs.readFileSync(path.join(tmp, 'src-tauri/tauri.conf.json'), 'utf8')).version).toBe('2.4.1');
      expect(fs.readFileSync(path.join(tmp, 'src-tauri/Cargo.toml'), 'utf8')).toContain('version = "2.4.1"');
      const html = fs.readFileSync(path.join(tmp, 'public/download.html'), 'utf8');
      expect(html).toContain("var currentVersion = '2.4.1';");
      expect(html).toContain('FareedHusseinQuran-v2.4.1.apk');
      expect(html).toContain('FareedHusseinQuran-Setup-v2.4.1.exe');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('patch helpers update Cargo.toml and download.html cleanly', () => {
    expect(patchCargoTomlVersion('[package]\nversion = "2.0.0"\n', '3.0.1')).toContain('version = "3.0.1"');
    const html = patchDownloadHtmlVersion(
      "var currentVersion = '2.0.0'; FareedHusseinQuran-v2.0.0.ipa FareedHusseinQuran-v2.0.0.dmg FareedHusseinQuran-v2.0.0.AppImage",
      '3.0.1'
    );
    expect(html).toContain("var currentVersion = '3.0.1';");
    expect(html).toContain('FareedHusseinQuran-v3.0.1.ipa');
    expect(html).toContain('FareedHusseinQuran-v3.0.1.dmg');
    expect(html).toContain('FareedHusseinQuran-v3.0.1.AppImage');
  });

  it('compares semver cleanly and carries fullApkSha256 into update evaluations', () => {
    expect(compareSemver('2.0.1', '2.0.0')).toBe(1);
    expect(compareSemver('v2.0.0', '2.0.0')).toBe(0);
    expect(compareSemver('1.9.9', '2.0.0')).toBe(-1);

    const sha = 'a'.repeat(64);
    const current = {
      nativeVersionCode: 2000,
      nativeVersionName: '2.0.0',
      otaVersionCode: 0,
      otaVersionName: '',
      effectiveVersionCode: 2000,
      effectiveVersionName: '2.0.0',
    };
    const manifest = buildUpdateManifest({
      fullApkName: 'FareedHusseinQuran-v2.1.0.apk',
      fullApkSizeBytes: 123456,
      fullApkSha256: sha,
    });
    expect(manifest.updateStrategy.fullNativeApk.sha256).toBe(sha);

    const ev = evaluateAppUpdate(current, {
      ...manifest,
      versionName: '2.1.0',
      versionCode: 2000, // Even if versionCode wasn't bumped, semver detects the newer release!
      minNativeVersionCode: 2005,
    });
    expect(ev.status).toBe('full_apk_required');
    expect(ev.fullApkSha256).toBe(sha);
    expect(ev.fullApkUrl).toContain('FareedHusseinQuran-v2.1.0.apk');

    const fbEv = evaluateFirebaseAppUpdate(current, {
      versionCode: 2010,
      versionName: '2.2.0',
      minNativeVersionCode: 2005,
      fullApkSha256: sha,
      updatedAt: Date.now(),
    });
    expect(fbEv.status).toBe('full_apk_required');
    expect(fbEv.fullApkSha256).toBe(sha);
    expect(fbEv.fullApkUrl).toContain('FareedHusseinQuran-v2.2.0.apk');
  });

  it('wires resolve_version, versioned filenames, assetlinks.json, and deep-link handoff across workflows and pages', () => {
    const releaseWf = fs.readFileSync(path.join(root, '.github/workflows/release.yml'), 'utf8');
    expect(releaseWf).toContain('resolve_version:');
    expect(releaseWf).toContain('node scripts/set-version.mjs');
    expect(releaseWf).toContain('FareedHusseinQuran-v${APP_VER}.apk');
    expect(releaseWf).toContain('FareedHusseinQuran-v${APP_VER}.ipa');
    expect(releaseWf).toContain('FareedHusseinQuran-Setup-v${APP_VER}.exe');
    expect(releaseWf).toContain('FareedHusseinQuran-v${APP_VER}.dmg');
    expect(releaseWf).toContain('FareedHusseinQuran-v${APP_VER}.AppImage');
    expect(releaseWf).toContain('release-files/assetlinks.json');
    expect(releaseWf).toContain('.well-known/assetlinks.json');
    expect(releaseWf).toContain('CURRENT_PROJECT_VERSION');

    const downloadHtml = fs.readFileSync(path.join(root, 'public/download.html'), 'utf8');
    expect(downloadHtml).toContain('deepLinkBanner');
    expect(downloadHtml).toContain('openInAppBtn');
    expect(downloadHtml).toContain("LATEST_DL + '/' + versionedName('android', currentVersion)");

    const settings = fs.readFileSync(path.join(root, 'src/pages/SettingsPage.tsx'), 'utf8');
    expect(settings).toContain('canRequestInstallPackages');
    expect(settings).toContain('openInstallPermissionSettings');
    expect(settings).toContain('السماح بتثبيت التطبيقات للتحديث');
  });

  it('guards against mismatched Surah 76 audio, removes in-app gallery/download page, replaces superseded releases, and documents mandatory versioning', () => {
    const home = fs.readFileSync(path.join(root, 'src/pages/HomePage.tsx'), 'utf8');
    const more = fs.readFileSync(path.join(root, 'src/pages/MorePage.tsx'), 'utf8');
    const updateModal = fs.readFileSync(path.join(root, 'src/components/AppUpdateModal.tsx'), 'utf8');
    const settings = fs.readFileSync(path.join(root, 'src/pages/SettingsPage.tsx'), 'utf8');
    const viteCfg = fs.readFileSync(path.join(root, 'vite.config.ts'), 'utf8');
    const releaseWf = fs.readFileSync(path.join(root, '.github/workflows/release.yml'), 'utf8');
    const iosWf = fs.readFileSync(path.join(root, '.github/workflows/ios.yml'), 'utf8');
    const desktopWf = fs.readFileSync(path.join(root, '.github/workflows/desktop.yml'), 'utf8');
    const publishScript = fs.readFileSync(path.join(root, 'scripts/publish-release-asset.mjs'), 'utf8');
    const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
    const contributing = fs.readFileSync(path.join(root, 'CONTRIBUTING.md'), 'utf8');
    const bundledSrc = fs.readFileSync(path.join(root, 'src/data/bundledRecitations.ts'), 'utf8');

    expect(home).not.toContain('download.html');
    expect(more).not.toContain('download.html');
    expect(updateModal).not.toContain('download.html');
    expect(settings).not.toContain('download.html');
    expect(viteCfg).toContain('CAPACITOR_BUILD');
    expect(releaseWf).toContain('CAPACITOR_BUILD=true npm run build');
    expect(releaseWf).toContain('publish_android:');
    expect(releaseWf).toContain('publish_windows:');
    expect(releaseWf).toContain('publish_linux:');
    expect(releaseWf).toContain('publish_ios:');
    expect(releaseWf).toContain('publish_macos:');
    expect(releaseWf).toContain('timeout-minutes: 360');
    expect(iosWf).toContain('timeout-minutes: 360');
    expect(desktopWf).toContain("macos-15' && 360");
    expect(publishScript).toContain('Replaced & removed old release');
    expect(isAssetForVersion('FareedHusseinQuran-v2.1.5.apk', '2.1.5')).toBe(true);
    expect(isAssetForVersion('FareedHusseinQuran-v2.1.5.dmg', '2.1.5')).toBe(true);
    expect(isAssetForVersion('update-manifest.json', '2.1.5')).toBe(true);
    expect(isAssetForVersion('FareedHusseinQuran-v2.1.4.apk', '2.1.5')).toBe(false);
    expect(readme).toContain('npm run version:set');
    expect(contributing).toContain('update-manifest.json');
    expect(bundledSrc).toContain('isMismatchedBundledSurah76Audio');
  });

  it('extracts verified SHA-256 digests from GitHub Releases API when manifest fetch fails due to CORS', async () => {
    const apkSha = '4c9b4a64a11cc366aad68823565357c619d886dbdcf01bae43b4d7ce26b3bc50';
    const deltaSha = 'a12bc57bad4275a71e8c5a9dd549eef2aa4b405a197d1e54f8529e9e1a3a488d';

    expect(parseAssetSha256Digest(`sha256:${apkSha.toUpperCase()}`)).toBe(apkSha);
    expect(parseAssetSha256Digest(deltaSha)).toBe(deltaSha);
    expect(parseAssetSha256Digest('sha256:not-a-hash')).toBe('');
    expect(parseAssetSha256Digest(undefined)).toBe('');

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('api.github.com')) {
        return new Response(
          JSON.stringify({
            tag_name: '2.1.4',
            assets: [
              {
                name: 'FareedHusseinQuran-v2.1.4.apk',
                size: 33867676,
                digest: `sha256:${apkSha}`,
                browser_download_url:
                  'https://github.com/ISO-ROMEO/FARIED-DOWNLOADER-APP/releases/download/2.1.4/FareedHusseinQuran-v2.1.4.apk',
              },
              {
                name: 'FareedHusseinQuran-delta-web-v2.1.4.zip',
                size: 6844098,
                digest: `sha256:${deltaSha}`,
                browser_download_url:
                  'https://github.com/ISO-ROMEO/FARIED-DOWNLOADER-APP/releases/download/2.1.4/FareedHusseinQuran-delta-web-v2.1.4.zip',
              },
              {
                name: 'update-manifest.json',
                size: 1642,
                browser_download_url:
                  'https://github.com/ISO-ROMEO/FARIED-DOWNLOADER-APP/releases/download/2.1.4/update-manifest.json',
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      // Simulate CORS failure on both Pages and release-assets update-manifest.json
      throw new TypeError('Failed to fetch');
    });

    try {
      const ev = await fetchDirectReleaseFromApi({
        nativeVersionCode: 2013,
        nativeVersionName: '2.1.3',
        otaVersionCode: 0,
        otaVersionName: '',
        effectiveVersionCode: 2013,
        effectiveVersionName: '2.1.3',
      });
      expect(ev).not.toBeNull();
      expect(ev?.status).toBe('full_apk_required');
      expect(ev?.latestVersionName).toBe('2.1.4');
      expect(ev?.fullApkSha256).toBe(apkSha);
      expect(ev?.deltaSha256).toBe(deltaSha);
    } finally {
      fetchSpy.mockRestore();
    }

    const releaseWf = fs.readFileSync(path.join(root, '.github/workflows/release.yml'), 'utf8');
    const publishScript = fs.readFileSync(path.join(root, 'scripts/publish-release-asset.mjs'), 'utf8');
    expect(releaseWf).toContain('node scripts/publish-release-asset.mjs');
    expect(publishScript).toContain("update-manifest.json");
  });
});
