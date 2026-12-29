import { Capacitor, registerPlugin } from '@capacitor/core';

export interface NativeAlarmPayload {
  id: number;
  atMs: number;
  title: string;
  body: string;
  resName: string;
  route: string;
  kind: 'adhan' | 'pre_adhan' | 'azkar';
  prayerKey?: string;
  skipKey?: string;
}

export interface NativeAlarmPermissions {
  canScheduleExactAlarms: boolean;
  ignoringBatteryOptimizations: boolean;
  hasLocationPermission?: boolean;
  isLocationEnabled?: boolean;
}

export interface NativeLocationResult {
  granted: boolean;
  lat?: number;
  lng?: number;
  accuracy?: number;
  provider?: string;
  code?: 'PERMISSION_DENIED' | 'LOCATION_DISABLED' | 'TIMEOUT' | 'UNAVAILABLE';
}

interface NativeAdhanPluginInterface {
  scheduleAlarms(options: { alarms: NativeAlarmPayload[] }): Promise<{ scheduled: number; exactAllowed: boolean }>;
  cancelAllAlarms(): Promise<void>;
  stopAdhan(): Promise<void>;
  playLocalAlarm(options: {
    resName: string;
    title: string;
    body: string;
    route: string;
    kind: 'adhan' | 'azkar';
    prayerKey?: string;
  }): Promise<{ ok: boolean }>;
  getCurrentLocation(): Promise<NativeLocationResult>;
  getPermissions(): Promise<NativeAlarmPermissions>;
  openExactAlarmSettings(): Promise<void>;
  openBatteryOptimizationSettings(): Promise<void>;
  openLocationSettings(): Promise<void>;
  setSystemBars(options: {
    statusBarColor: string;
    navBarColor: string;
    isDark: boolean;
  }): Promise<void>;
  setDoublePowerSilenceEnabled(options: { enabled: boolean }): Promise<{ ok: boolean; enabled: boolean }>;
  startMediaKeepAlive(options: {
    title: string;
    artist: string;
    isPlaying: boolean;
    mode?: 'media' | 'transfer';
  }): Promise<{ ok: boolean }>;
  stopMediaKeepAlive(): Promise<void>;
  skipPrayerOccurrence(options: { skipKey: string }): Promise<{ ok: boolean }>;
}

const NativeAdhan = registerPlugin<NativeAdhanPluginInterface>('NativeAdhan');

export function isAndroidNative(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function scheduleNativeAlarms(
  alarms: NativeAlarmPayload[]
): Promise<{ ok: boolean; scheduled: number; exactAllowed: boolean }> {
  if (!isAndroidNative()) {
    return { ok: false, scheduled: 0, exactAllowed: false };
  }
  try {
    const res = await NativeAdhan.scheduleAlarms({ alarms });
    return {
      ok: true,
      scheduled: res?.scheduled ?? alarms.length,
      exactAllowed: res?.exactAllowed ?? true,
    };
  } catch (err) {
    console.warn('[nativeAdhan] scheduleNativeAlarms failed:', err);
    return { ok: false, scheduled: 0, exactAllowed: false };
  }
}

export async function cancelNativeAlarms(): Promise<void> {
  if (!isAndroidNative()) return;
  try {
    await NativeAdhan.cancelAllAlarms();
  } catch {
    // ignore
  }
}

export async function stopNativeAdhan(): Promise<void> {
  if (!isAndroidNative()) return;
  try {
    await NativeAdhan.stopAdhan();
  } catch {
    // ignore
  }
}

export async function playNativeLocalAlarm(options: {
  resName: string;
  title: string;
  body: string;
  route: string;
  kind: 'adhan' | 'azkar';
  prayerKey?: string;
}): Promise<boolean> {
  if (!isAndroidNative()) return false;
  try {
    const res = await NativeAdhan.playLocalAlarm(options);
    return Boolean(res?.ok);
  } catch (err) {
    console.warn('[nativeAdhan] playNativeLocalAlarm failed:', err);
    return false;
  }
}

export async function getNativeAlarmPermissions(): Promise<NativeAlarmPermissions | null> {
  if (!isAndroidNative()) return null;
  try {
    return await NativeAdhan.getPermissions();
  } catch {
    return null;
  }
}

export async function openExactAlarmSettings(): Promise<void> {
  if (!isAndroidNative()) return;
  try {
    await NativeAdhan.openExactAlarmSettings();
  } catch {
    // ignore
  }
}

export async function openBatteryOptimizationSettings(): Promise<void> {
  if (!isAndroidNative()) return;
  try {
    await NativeAdhan.openBatteryOptimizationSettings();
  } catch {
    // ignore
  }
}

export async function getNativeCurrentLocation(): Promise<NativeLocationResult | null> {
  if (!isAndroidNative()) return null;
  try {
    return await NativeAdhan.getCurrentLocation();
  } catch (err) {
    console.warn('[nativeAdhan] getNativeCurrentLocation failed:', err);
    return null;
  }
}

export async function openNativeLocationSettings(): Promise<void> {
  if (!isAndroidNative()) return;
  try {
    await NativeAdhan.openLocationSettings();
  } catch {
    // ignore
  }
}

export async function syncNativeSystemBarsColor(
  statusBarColor: string,
  navBarColor: string,
  isDark: boolean
): Promise<void> {
  if (!isAndroidNative()) return;
  try {
    await NativeAdhan.setSystemBars({ statusBarColor, navBarColor, isDark });
  } catch {
    // ignore on older native builds without plugin
  }
}

export async function setNativeDoublePowerSilenceEnabled(enabled: boolean): Promise<void> {
  if (!isAndroidNative()) return;
  try {
    await NativeAdhan.setDoublePowerSilenceEnabled({ enabled });
  } catch {
    // ignore on older native builds without plugin
  }
}

export async function startNativeMediaKeepAlive(params: {
  title: string;
  artist: string;
  isPlaying: boolean;
  mode?: 'media' | 'transfer';
}): Promise<void> {
  if (!isAndroidNative()) return;
  try {
    await NativeAdhan.startMediaKeepAlive(params);
  } catch {
    // ignore on older native builds without plugin
  }
}

export async function stopNativeMediaKeepAlive(): Promise<void> {
  if (!isAndroidNative()) return;
  try {
    await NativeAdhan.stopMediaKeepAlive();
  } catch {
    // ignore on older native builds without plugin
  }
}

// Coordinated on-demand background service state (battery saver: stops immediately when idle)
let activeMediaState: { title: string; artist: string } | null = null;
const activeTransfers = new Map<string, { title: string; body: string }>();

function syncCoordinatedKeepAlive(): void {
  if (activeMediaState) {
    void startNativeMediaKeepAlive({
      title: activeMediaState.title,
      artist: activeMediaState.artist,
      isPlaying: true,
      mode: 'media',
    });
    return;
  }
  const latestTransfer = Array.from(activeTransfers.values()).pop();
  if (latestTransfer) {
    void startNativeMediaKeepAlive({
      title: latestTransfer.title,
      artist: latestTransfer.body,
      isPlaying: true,
      mode: 'transfer',
    });
    return;
  }
  void stopNativeMediaKeepAlive();
}

export function setNativeMediaPlaying(
  playing: boolean,
  meta?: { title: string; artist: string }
): void {
  if (playing && meta) {
    activeMediaState = {
      title: meta.title || 'تلاوة القرآن الكريم',
      artist: meta.artist || 'القارئ فريد حسين',
    };
  } else {
    activeMediaState = null;
  }
  syncCoordinatedKeepAlive();
}

export function setNativeTransferActive(
  transferId: string,
  active: boolean,
  meta?: { title: string; body: string }
): void {
  if (!transferId) return;
  if (active && meta) {
    activeTransfers.set(transferId, {
      title: meta.title || 'جارٍ العمل في الخلفية',
      body: meta.body || 'تطبيق القارئ فريد حسين',
    });
  } else {
    activeTransfers.delete(transferId);
  }
  syncCoordinatedKeepAlive();
}

export function getActiveNativeTransferCount(): number {
  return activeTransfers.size;
}

export async function skipNativePrayerOccurrence(skipKey: string): Promise<void> {
  if (!isAndroidNative() || !skipKey) return;
  try {
    await NativeAdhan.skipPrayerOccurrence({ skipKey });
  } catch {
    // ignore on older native builds without plugin
  }
}
