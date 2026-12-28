import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (relPath: string) =>
  fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');

describe('Persistent cross-route audio & battery-saving background execution', () => {
  it('removes ephemeral local <audio> elements from Nasheeds, Reciters, Archive, and Shared pages', () => {
    const files = [
      'src/pages/NasheedsPage.tsx',
      'src/pages/RecitersPage.tsx',
      'src/features/islamiyat/IslamiyatArchiveView.tsx',
      'src/pages/SharedContentPage.tsx',
    ];
    for (const file of files) {
      const src = read(file);
      expect(src, `${file} must not mount a local <audio> element that stops on navigation`).not.toMatch(
        /<audio[\s>]/
      );
      expect(src, `${file} must delegate playback to externalAudioEngine`).toContain(
        'externalAudioEngine'
      );
    }
  });

  it('mounts ExternalMiniPlayer in AppShell so external audio stays controllable from Home', () => {
    const shell = read('src/components/layout/AppShell.tsx');
    expect(shell).toContain('ExternalMiniPlayer');
    expect(shell).toContain('externalAudioEngine');
  });

  it('stops native foreground keep-alive immediately on pause, ended, error, and close in both audio engines', () => {
    const primary = read('src/engines/audioEngine.ts');
    const external = read('src/engines/externalAudioEngine.ts');

    expect(primary).not.toContain('isPlaying: false');
    expect(primary).toContain('setNativeMediaPlaying(false)');
    expect(primary).toContain("claimActiveAudioOwner('primary')");

    expect(external).toContain('setNativeMediaPlaying(true,');
    expect(external).toContain('setNativeMediaPlaying(false)');
    expect(external).toContain("claimActiveAudioOwner('external')");
  });

  it('releases wake locks and stops MediaKeepAliveService when paused or in transfer mode finishes', () => {
    const java = read('scripts/android-native/MediaKeepAliveService.java');
    expect(java).toContain('if (!isPlaying && !isTransfer)');
    expect(java).toContain('stopServiceGracefully()');
    expect(java).toContain('releaseLocks()');
    expect(java).toContain('START_NOT_STICKY');
    expect(java).toContain('MODE_TRANSFER');
    expect(java).toContain('TRANSFER_CHANNEL_ID');
    expect(java).toContain('MAX_TRANSFER_WAKELOCK_MS');
  });

  it('declares dataSync foreground service support on Android 14+', () => {
    const cfg = read('scripts/configure-android-release.mjs');
    expect(cfg).toContain('android.permission.FOREGROUND_SERVICE_DATA_SYNC');
    expect(cfg).toContain('mediaPlayback|dataSync');
  });

  it('wires upload and download progress to notificationPlanner and on-demand transfer keep-alive', () => {
    const planner = read('src/services/notificationPlanner.ts');
    const dm = read('src/services/downloadManager.ts');
    const extCache = read('src/services/externalAudioCache.ts');

    expect(planner).toContain('export function notifyDownloadProgress');
    expect(planner).toContain('setNativeTransferActive(transferKey, true');
    expect(planner).toContain('setNativeTransferActive(transferKey, false)');
    expect(dm).toContain('notifyDownloadProgress(');
    expect(extCache).toContain('notifyDownloadProgress(');
  });

  it('gates background polling timers on document visibility and skips redundant Android Adhan polling', () => {
    const app = read('src/App.tsx');
    const prayer = read('src/pages/PrayerTimesPage.tsx');
    const sleep = read('src/components/SleepOverlay.tsx');

    expect(app).toContain("document.visibilityState === 'hidden'");
    expect(app).toContain('settings.notifAdhan && !isAndroidNative()');
    expect(prayer).toContain("document.visibilityState === 'hidden'");
    expect(sleep).toContain("document.visibilityState === 'hidden'");
  });
});
