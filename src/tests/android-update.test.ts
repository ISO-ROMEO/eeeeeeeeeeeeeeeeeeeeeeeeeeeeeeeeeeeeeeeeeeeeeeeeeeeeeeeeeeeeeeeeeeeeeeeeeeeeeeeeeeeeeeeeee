import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeVersionCode,
  detectInstalledCompileSdk,
  patchAndroidManifest,
  patchAndroidStyles,
  patchBuildGradle,
  patchVariablesGradle,
} from '../../scripts/configure-android-release.mjs';

const root = process.cwd();

const SAMPLE_GRADLE = `
android {
    namespace "com.isoromeo.faridhussain.reader"
    defaultConfig {
        applicationId "com.isoromeo.faridhussain.reader"
        minSdkVersion rootProject.ext.minSdkVersion
        targetSdkVersion rootProject.ext.targetSdkVersion
        versionCode 1
        versionName "1.0"
    }
    buildTypes {
        release {
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
        }
    }
}
`;

const SAMPLE_VARS = `
ext {
    minSdkVersion = 26
    compileSdkVersion = 37
    targetSdkVersion = 37
}
`;

const SAMPLE_MANIFEST = `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application android:allowBackup="false">
    </application>
</manifest>`;

describe('Android In-Place Update, Maximum Device Compatibility & Portrait Icon Pipeline', () => {
  it('monotonically increments versionCode, locks appId, enables Universal ABI/MultiDex and V1+V2+V3 signing', () => {
    expect(computeVersionCode({ GITHUB_RUN_NUMBER: '7' })).toBe(2007);
    expect(computeVersionCode({ GITHUB_RUN_NUMBER: '8' })).toBe(2008);
    expect(computeVersionCode({ ANDROID_VERSION_CODE: '2500' })).toBe(2500);

    const patched = patchBuildGradle(SAMPLE_GRADLE, {
      versionCode: 1008,
      versionName: '1.0.1',
      enableReleaseSigning: true,
      storeFilePath: 'release.keystore',
    });

    expect(patched).toContain('applicationId "com.isoromeo.faridhussain.reader"');
    expect(patched).toContain('versionCode 1008');
    expect(patched).toContain('versionName "1.0.1"');
    expect(patched).toContain('multiDexEnabled true');
    expect(patched).toContain("abiFilters 'armeabi-v7a', 'arm64-v8a', 'x86', 'x86_64'");
    expect(patched).toContain('enable false');
    expect(patched).toContain('useLegacyPackaging true');
    expect(patched).toContain('enableV1Signing true');
    expect(patched).toContain('enableV2Signing true');
    expect(patched).toContain('enableV3Signing true');
    expect(patched).toContain('proguard-android-optimize.txt');
    expect(patched).not.toContain('proguard-android.txt');

    // Without release keystore, must NOT inject an empty debug signingConfig override
    const debugPatched = patchBuildGradle(SAMPLE_GRADLE, {
      versionCode: 1008,
      versionName: '1.0.1',
      enableReleaseSigning: false,
    });
    expect(debugPatched).not.toContain('signingConfigs {');
    expect(debugPatched).toContain('proguard-android-optimize.txt');

    // Idempotency: running patchers twice must not duplicate blocks
    const patchedTwice = patchBuildGradle(patched, {
      versionCode: 1008,
      versionName: '1.0.1',
      enableReleaseSigning: true,
      storeFilePath: 'release.keystore',
    });
    expect(patchedTwice).toBe(patched);
  });

  it('targets compileSdk 37 (with 36/35 fallback detection), Capacitor 9 minSdk 26, stable targetSdk 35, and avoids restricted/hardware-blocking flags in AndroidManifest', () => {
    const vars = patchVariablesGradle(SAMPLE_VARS);
    expect(vars).toContain('minSdkVersion = 26');
    expect(vars).toContain('compileSdkVersion = 37');
    expect(vars).toContain('targetSdkVersion = 35');

    const vars36 = patchVariablesGradle(SAMPLE_VARS, { compileSdk: 36, targetSdk: 35 });
    expect(vars36).toContain('compileSdkVersion = 36');
    expect(vars36).toContain('targetSdkVersion = 35');

    expect(
      detectInstalledCompileSdk('/sdk', (p) => String(p).endsWith('android-37'))
    ).toBe(37);
    expect(
      detectInstalledCompileSdk('/sdk', (p) => String(p).endsWith('android-36'))
    ).toBe(36);
    expect(
      detectInstalledCompileSdk('/sdk', (p) => String(p).endsWith('android-35'))
    ).toBe(35);

    const manifest = patchAndroidManifest(SAMPLE_MANIFEST);
    expect(manifest).toContain('android:installLocation="auto"');
    expect(manifest).toContain('android:allowBackup="false"');
    expect(manifest).toContain('android:usesCleartextTraffic="false"');
    expect(manifest).not.toContain('android:extractNativeLibs');
    expect(manifest).not.toContain('android.permission.USE_EXACT_ALARM');
    expect(manifest).toContain('android.hardware.sensor.compass');
    expect(manifest).toContain('android:required="false"');
    expect(patchAndroidManifest(manifest)).toBe(manifest);

    const r8Gradle = patchBuildGradle(SAMPLE_GRADLE, {
      versionCode: 2001,
      versionName: '2.0.0',
      enableReleaseSigning: false,
    });
    expect(r8Gradle).toContain('minifyEnabled true');
    expect(r8Gradle).toContain('shrinkResources true');

    const styles = patchAndroidStyles('', false);
    expect(styles).toContain('#EEF3EC');
    expect(patchAndroidStyles(styles, false)).toBe(styles);
  });

  it('wires configure-android-release.mjs, Android SDK 35/36/37, Node 24, and portrait icon sync into Android workflows', () => {
    const androidWf = fs.readFileSync(path.join(root, '.github/workflows/android.yml'), 'utf8');
    const releaseWf = fs.readFileSync(path.join(root, '.github/workflows/release.yml'), 'utf8');

    for (const wf of [androidWf, releaseWf]) {
      expect(wf).toContain('node scripts/configure-android-release.mjs');
      expect(wf).toContain('ANDROID_KEYSTORE_BASE64');
      expect(wf).toContain('assembleRelease');
      expect(wf).toContain("node-version: '24'");
      expect(wf).toContain('platforms;android-37');
      expect(wf).toContain('platforms;android-36');
      expect(wf).toContain('platforms;android-35');
    }
  });

  it('has portrait-generated PWA/iOS icons present in public/ and resources/', () => {
    for (const rel of [
      'public/pwa-192x192.png',
      'public/app-icon-512.png',
      'public/pwa-maskable-512x512.png',
      'public/apple-touch-icon.png',
      'public/favicon.ico',
      'resources/icon.png',
      'resources/icon-foreground.png',
      'resources/icon-background.png',
    ]) {
      const full = path.join(root, rel);
      expect(fs.existsSync(full)).toBe(true);
      expect(fs.statSync(full).size).toBeGreaterThan(1000);
    }
  });

  it('registers native Android background Adhan service, alarm receiver, location permissions, and bundles local MP3 audio assets', () => {
    const manifest = patchAndroidManifest(SAMPLE_MANIFEST);
    expect(manifest).toContain('android.permission.ACCESS_FINE_LOCATION');
    expect(manifest).toContain('android.permission.ACCESS_COARSE_LOCATION');
    expect(manifest).toContain('android.permission.SCHEDULE_EXACT_ALARM');
    expect(manifest).toContain('android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK');
    expect(manifest).toContain('android.permission.RECEIVE_BOOT_COMPLETED');
    expect(manifest).toContain('AdhanAlarmReceiver');
    expect(manifest).toContain('AdhanPlaybackService');

    for (const rel of [
      'scripts/android-native/AdhanAlarmReceiver.java',
      'scripts/android-native/AdhanPlaybackService.java',
      'scripts/android-native/NativeAdhanPlugin.java',
    ]) {
      const full = path.join(root, rel);
      expect(fs.existsSync(full)).toBe(true);
      expect(fs.statSync(full).size).toBeGreaterThan(4_000);
    }

    const pluginJava = fs.readFileSync(
      path.join(root, 'scripts/android-native/NativeAdhanPlugin.java'),
      'utf8'
    );
    expect(pluginJava).toContain('public void getCurrentLocation');
    expect(pluginJava).toContain('LocationManagerCompat.isLocationEnabled');
    expect(pluginJava).toContain('ACCESS_FINE_LOCATION');
    expect(pluginJava).toContain('openLocationSettings');

    for (const rel of [
      'public/audio/adhan/adhan_makkah_fajr.mp3',
      'public/audio/adhan/adhan_minshawi.mp3',
      'public/audio/azkar/azkar_evening.mp3',
      'public/audio/azkar/azkar_sleep.mp3',
    ]) {
      const full = path.join(root, rel);
      expect(fs.existsSync(full)).toBe(true);
      expect(fs.statSync(full).size).toBeGreaterThan(40_000);
    }
    expect(fs.existsSync(path.join(root, 'public/audio/adhan/adhan_alafasy_fajr.mp3'))).toBe(false);
    expect(fs.existsSync(path.join(root, 'public/audio/azkar/azkar_morning.mp3'))).toBe(false);
  });

  it('wires native Google Play Services account picker plugin and play-services-auth dependency', async () => {
    const { buildMainActivityJava } = await import('../../scripts/configure-android-release.mjs');
    const patched = patchBuildGradle(SAMPLE_GRADLE, {
      versionCode: 1009,
      versionName: '1.0.1',
      enableReleaseSigning: true,
    });
    expect(patched).toContain('com.google.android.gms:play-services-auth:21.3.0');
    const mainJava = buildMainActivityJava();
    expect(mainJava).toContain('registerPlugin(NativeGoogleAuthPlugin.class);');
    expect(mainJava).toContain('path.matches("^/\\\\d+/\\\\d+$")');
    expect(mainJava).not.toMatch(/(?<!\\)\\d/);

    const googlePluginPath = path.join(root, 'scripts/android-native/NativeGoogleAuthPlugin.java');
    expect(fs.existsSync(googlePluginPath)).toBe(true);
    const java = fs.readFileSync(googlePluginPath, 'utf8');
    expect(java).toContain('@CapacitorPlugin(name = "NativeGoogleAuth")');
    expect(java).toContain('.requestIdToken(webClientId)');
    expect(java).toContain('startActivityForResult(call, signInIntent, "handleGoogleSignInResult")');
    expect(java).toContain('client.signOut()');
    expect(java).toContain('Boolean.TRUE.equals(call.getBoolean("promptSelectAccount", true))');
    expect(java).toContain('executor.shutdownNow()');

    const receiverJava = fs.readFileSync(
      path.join(root, 'scripts/android-native/AdhanAlarmReceiver.java'),
      'utf8'
    );
    expect(receiverJava.match(/try\s*\{\s*Intent stopSvc/g)?.length).toBe(2);

    const deltaJava = fs.readFileSync(
      path.join(root, 'scripts/android-native/DeltaUpdatePlugin.java'),
      'utf8'
    );
    expect(deltaJava).toContain('rawSha256 != null ? rawSha256.trim().toLowerCase() : ""');

    // Verify HTTPS App Links autoVerify filter and Digital Asset Links descriptor
    const manifestWithActivity = `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application android:allowBackup="false">
        <activity android:name=".MainActivity" android:exported="true">
        </activity>
    </application>
</manifest>`;
    const manifestWithLinks = patchAndroidManifest(manifestWithActivity);
    expect(manifestWithLinks).toContain('android:autoVerify="true"');
    expect(manifestWithLinks).toContain('android:host="iso-romeo.github.io"');
    expect(manifestWithLinks).toContain('android:pathPrefix="/FARIED-DOWNLOADER-APP"');
    expect(patchAndroidManifest(manifestWithLinks)).toBe(manifestWithLinks);
    expect(mainJava).toContain('org.json.JSONObject.quote');
    expect(mainJava).toContain('window.__PENDING_DEEP_LINK__');
    expect(fs.existsSync(path.join(root, 'public/.nojekyll'))).toBe(true);
    expect(fs.existsSync(path.join(root, 'public/.well-known/assetlinks.json'))).toBe(true);
  });
});
