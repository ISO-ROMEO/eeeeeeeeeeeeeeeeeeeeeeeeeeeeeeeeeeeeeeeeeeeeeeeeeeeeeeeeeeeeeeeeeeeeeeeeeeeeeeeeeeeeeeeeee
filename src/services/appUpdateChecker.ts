import { Capacitor, registerPlugin } from '@capacitor/core';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

export const PUBLIC_RELEASES_BASE_URL =
  'https://github.com/ISO-ROMEO/FARIED-DOWNLOADER-APP/releases/latest/download';

export const APP_VERSION_NAME = '1.3.24';
export const APP_VERSION_CODE_BASELINE = 1324;

const LAST_NOTIFIED_UPDATE_KEY = 'fh_last_notified_app_update_v1';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function logFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return errInfo;
}

export interface FirebaseAppUpdateDoc {
  versionCode: number;
  versionName: string;
  minNativeVersionCode?: number;
  deltaUrl?: string;
  deltaSha256?: string;
  deltaBytes?: number;
  fullApkUrl?: string;
  fullApkBytes?: number;
  releaseNotes?: string;
  mandatory?: boolean;
  updatedAt: number;
  updatedBy?: string;
}

export interface UpdateManifest {
  schemaVersion: number;
  appId: string;
  versionName: string;
  versionCode: number;
  minNativeVersionCode?: number;
  builtAt: string;
  signedForInPlaceUpdate?: boolean;
  updateStrategy?: {
    deltaUiOnly?: {
      artifact: string;
      estimatedBytes: number;
      sha256?: string;
    };
    fullNativeApk?: {
      artifact: string;
      sizeBytes?: number;
    };
  };
}

export interface AppVersionInfo {
  nativeVersionCode: number;
  nativeVersionName: string;
  otaVersionCode: number;
  otaVersionName: string;
  effectiveVersionCode: number;
  effectiveVersionName: string;
}

export interface DeltaProgressEvent {
  percent: number;
  stage: 'downloading' | 'verifying' | 'extracting' | 'audio' | 'installing' | 'restarting' | 'done';
  label: string;
}

export interface UpdateEvaluation {
  status: 'up_to_date' | 'delta_available' | 'full_apk_required';
  latestVersionCode: number;
  latestVersionName: string;
  deltaBytes: number;
  deltaUrl: string;
  deltaSha256: string;
  fullApkUrl: string;
  fullApkBytes: number;
  releaseNotes?: string;
  mandatory?: boolean;
  source?: 'firebase' | 'proxy' | 'manifest';
  message: string;
}

export type DownloadPlatformKey = 'android' | 'ios' | 'windows' | 'macos' | 'linux' | 'delta';

export function buildVersionedFilename(platform: DownloadPlatformKey, versionName: string): string {
  const safeVer =
    String(versionName || APP_VERSION_NAME)
      .trim()
      .replace(/^v/i, '')
      .replace(/[^0-9A-Za-z._-]/g, '')
      .slice(0, 32) || APP_VERSION_NAME;
  switch (platform) {
    case 'android':
      return `FareedHusseinQuran-v${safeVer}.apk`;
    case 'ios':
      return `FareedHusseinQuran-v${safeVer}.ipa`;
    case 'windows':
      return `FareedHusseinQuran-Setup-v${safeVer}.exe`;
    case 'macos':
      return `FareedHusseinQuran-v${safeVer}.dmg`;
    case 'linux':
      return `FareedHusseinQuran-v${safeVer}.AppImage`;
    case 'delta':
      return `FareedHusseinQuran-delta-web-v${safeVer}.zip`;
  }
}

interface DeltaUpdatePluginInterface {
  getAppVersionInfo(): Promise<AppVersionInfo>;
  canRequestInstallPackages(): Promise<{ allowed: boolean }>;
  openInstallPermissionSettings(): Promise<{ opened: boolean }>;
  restartApp(): Promise<{ ok: boolean }>;
  applyDeltaUpdate(options: {
    downloadUrl: string;
    sha256?: string;
    versionCode: number;
    versionName: string;
  }): Promise<{ ok: boolean; versionCode: number; versionName: string }>;
  downloadAndInstallApk(options: {
    downloadUrl: string;
    versionCode: number;
    versionName: string;
  }): Promise<{ ok: boolean; needsPermission?: boolean; restarted?: boolean }>;
  clearDeltaUpdate(): Promise<{ cleared: boolean }>;
  addListener(
    eventName: 'deltaProgress',
    cb: (data: DeltaProgressEvent) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const DeltaUpdate = registerPlugin<DeltaUpdatePluginInterface>('DeltaUpdate');

export function isDeltaUpdaterSupported(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export function isTauriDesktopRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  return '__TAURI_INTERNALS__' in window || '__TAURI__' in window;
}

export function isWebRuntime(): boolean {
  if (typeof window === 'undefined') return true;
  return !Capacitor.isNativePlatform() && !isTauriDesktopRuntime();
}

export function isAppUpdateCheckApplicable(): boolean {
  return isDeltaUpdaterSupported() || isTauriDesktopRuntime();
}

export function formatMegabytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  return (bytes / (1024 * 1024)).toFixed(1);
}

function sanitizeHttpsUrl(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export function evaluateAppUpdate(
  current: AppVersionInfo,
  manifest: UpdateManifest,
  baseUrl = PUBLIC_RELEASES_BASE_URL
): UpdateEvaluation {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const deltaArtifact =
    manifest.updateStrategy?.deltaUiOnly?.artifact || 'FareedHusseinQuran-delta-web.zip';
  const fullArtifact =
    manifest.updateStrategy?.fullNativeApk?.artifact || 'FareedHusseinQuran.apk';
  const deltaBytes = manifest.updateStrategy?.deltaUiOnly?.estimatedBytes || 0;
  const fullApkBytes = manifest.updateStrategy?.fullNativeApk?.sizeBytes || 0;
  const minNativeCode = manifest.minNativeVersionCode ?? APP_VERSION_CODE_BASELINE;
  const effectiveCurrentCode =
    current.effectiveVersionCode > 0 ? current.effectiveVersionCode : APP_VERSION_CODE_BASELINE;

  const baseEval: Omit<UpdateEvaluation, 'status' | 'message'> = {
    latestVersionCode: manifest.versionCode,
    latestVersionName: manifest.versionName,
    deltaBytes,
    deltaUrl: `${cleanBase}/${deltaArtifact}`,
    deltaSha256: manifest.updateStrategy?.deltaUiOnly?.sha256 || '',
    fullApkUrl: `${cleanBase}/${fullArtifact}`,
    fullApkBytes,
    source: 'manifest',
  };

  if (manifest.versionCode <= effectiveCurrentCode) {
    return {
      ...baseEval,
      status: 'up_to_date',
      message: 'أنت تستخدم أحدث نسخة متاحة بالفعل.',
    };
  }

  if (current.nativeVersionCode > 0 && current.nativeVersionCode < minNativeCode) {
    return {
      ...baseEval,
      status: 'full_apk_required',
      message: 'يتطلب هذا الإصدار تنزيل التطبيق الكامل لمرة واحدة لتحديث المكونات الأساسية.',
    };
  }

  return {
    ...baseEval,
    status: 'delta_available',
    message: deltaBytes
      ? `يتوفر تحديث خفيف (${formatMegabytes(deltaBytes)} م.ب فقط) يستبدل الملفات مباشرة داخل التطبيق دون إعادة تنزيل الحزمة الكاملة.`
      : 'يتوفر تحديث خفيف يستبدل الملفات مباشرة داخل التطبيق دون إعادة تنزيل الحزمة الكاملة.',
  };
}

export function evaluateFirebaseAppUpdate(
  current: AppVersionInfo,
  remote: FirebaseAppUpdateDoc
): UpdateEvaluation {
  const effectiveCurrentCode =
    current.effectiveVersionCode > 0 ? current.effectiveVersionCode : APP_VERSION_CODE_BASELINE;
  const deltaUrl =
    sanitizeHttpsUrl(remote.deltaUrl) ||
    `${PUBLIC_RELEASES_BASE_URL}/FareedHusseinQuran-delta-web.zip`;
  const fullApkUrl =
    sanitizeHttpsUrl(remote.fullApkUrl) || `${PUBLIC_RELEASES_BASE_URL}/FareedHusseinQuran.apk`;
  const deltaBytes = Number(remote.deltaBytes || 0);
  const fullApkBytes = Number(remote.fullApkBytes || 0);
  const minNativeCode = remote.minNativeVersionCode ?? APP_VERSION_CODE_BASELINE;

  const baseEval: Omit<UpdateEvaluation, 'status' | 'message'> = {
    latestVersionCode: Math.round(remote.versionCode),
    latestVersionName: String(remote.versionName || APP_VERSION_NAME).trim().slice(0, 40),
    deltaBytes: Number.isFinite(deltaBytes) && deltaBytes > 0 ? deltaBytes : 0,
    deltaUrl,
    deltaSha256: String(remote.deltaSha256 || '').trim().slice(0, 128),
    fullApkUrl,
    fullApkBytes: Number.isFinite(fullApkBytes) && fullApkBytes > 0 ? fullApkBytes : 0,
    releaseNotes: remote.releaseNotes ? String(remote.releaseNotes).trim().slice(0, 800) : undefined,
    mandatory: Boolean(remote.mandatory),
    source: 'firebase',
  };

  if (baseEval.latestVersionCode <= effectiveCurrentCode) {
    return {
      ...baseEval,
      status: 'up_to_date',
      message: 'أنت تستخدم أحدث نسخة متاحة بالفعل.',
    };
  }

  if (current.nativeVersionCode > 0 && current.nativeVersionCode < minNativeCode) {
    return {
      ...baseEval,
      status: 'full_apk_required',
      message: `يتوفر إصدار جديد (${baseEval.latestVersionName}) يتطلب تنزيل الحزمة الكاملة لمرة واحدة.`,
    };
  }

  return {
    ...baseEval,
    status: 'delta_available',
    message: baseEval.deltaBytes
      ? `يتوفر تحديث جديد (${baseEval.latestVersionName} · ${formatMegabytes(baseEval.deltaBytes)} م.ب) جاهز للتثبيت المباشر.`
      : `يتوفر تحديث خفيف جديد (${baseEval.latestVersionName}) جاهز للتثبيت المباشر داخل التطبيق.`,
  };
}

export async function getInstalledVersionInfo(): Promise<AppVersionInfo> {
  if (isDeltaUpdaterSupported()) {
    try {
      return await DeltaUpdate.getAppVersionInfo();
    } catch {
      // Fallback for older native builds lacking DeltaUpdatePlugin
    }
  }
  return {
    nativeVersionCode: 0,
    nativeVersionName: APP_VERSION_NAME,
    otaVersionCode: 0,
    otaVersionName: '',
    effectiveVersionCode: APP_VERSION_CODE_BASELINE,
    effectiveVersionName: APP_VERSION_NAME,
  };
}

export async function fetchFirebaseAppUpdateConfig(): Promise<FirebaseAppUpdateDoc | null> {
  const path = 'appConfig/appUpdate';
  try {
    const snap = await getDoc(doc(db, 'appConfig', 'appUpdate'));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<FirebaseAppUpdateDoc>;
    if (!data || !Number.isFinite(Number(data.versionCode)) || !data.versionName) {
      return null;
    }
    return {
      versionCode: Math.round(Number(data.versionCode)),
      versionName: String(data.versionName).trim().slice(0, 40),
      minNativeVersionCode:
        typeof data.minNativeVersionCode === 'number' && Number.isFinite(data.minNativeVersionCode)
          ? Math.round(data.minNativeVersionCode)
          : undefined,
      deltaUrl: sanitizeHttpsUrl(data.deltaUrl),
      deltaSha256: typeof data.deltaSha256 === 'string' ? data.deltaSha256.trim().slice(0, 128) : '',
      deltaBytes: typeof data.deltaBytes === 'number' && data.deltaBytes >= 0 ? data.deltaBytes : 0,
      fullApkUrl: sanitizeHttpsUrl(data.fullApkUrl),
      fullApkBytes:
        typeof data.fullApkBytes === 'number' && data.fullApkBytes >= 0 ? data.fullApkBytes : 0,
      releaseNotes:
        typeof data.releaseNotes === 'string' ? data.releaseNotes.trim().slice(0, 800) : '',
      mandatory: Boolean(data.mandatory),
      updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : Date.now(),
      updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : undefined,
    };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    if (code === 'permission-denied') {
      logFirestoreError(err, OperationType.GET, path);
    }
    return null;
  }
}

export async function saveFirebaseAppUpdateConfig(
  input: Omit<FirebaseAppUpdateDoc, 'updatedAt' | 'updatedBy'>,
  actorUid: string
): Promise<FirebaseAppUpdateDoc> {
  const path = 'appConfig/appUpdate';
  const versionCode = Math.max(1, Math.min(9999999, Math.round(Number(input.versionCode || 1))));
  const versionName = String(input.versionName || '').trim().slice(0, 40);
  if (!versionName) {
    throw new Error('أدخل رقم الإصدار (مثل 1.3.2).');
  }

  const payload: FirebaseAppUpdateDoc = {
    versionCode,
    versionName,
    minNativeVersionCode: input.minNativeVersionCode
      ? Math.max(1, Math.min(9999999, Math.round(input.minNativeVersionCode)))
      : APP_VERSION_CODE_BASELINE,
    deltaUrl: sanitizeHttpsUrl(input.deltaUrl),
    deltaSha256: String(input.deltaSha256 || '').trim().slice(0, 128),
    deltaBytes:
      typeof input.deltaBytes === 'number' && Number.isFinite(input.deltaBytes) && input.deltaBytes >= 0
        ? Math.min(500_000_000, Math.round(input.deltaBytes))
        : 0,
    fullApkUrl: sanitizeHttpsUrl(input.fullApkUrl),
    fullApkBytes:
      typeof input.fullApkBytes === 'number' &&
      Number.isFinite(input.fullApkBytes) &&
      input.fullApkBytes >= 0
        ? Math.min(1_000_000_000, Math.round(input.fullApkBytes))
        : 0,
    releaseNotes: String(input.releaseNotes || '').trim().slice(0, 800),
    mandatory: Boolean(input.mandatory),
    updatedAt: Date.now(),
    updatedBy: actorUid,
  };

  try {
    await setDoc(doc(db, 'appConfig', 'appUpdate'), payload);
    return payload;
  } catch (err) {
    const info = logFirestoreError(err, OperationType.WRITE, path);
    throw new Error(JSON.stringify(info));
  }
}

async function fetchServerUpdateProxy(): Promise<{
  ok: boolean;
  versionName: string;
  versionCode: number;
  minNativeVersionCode?: number;
  releaseNotes?: string;
  assets?: {
    android?: { sizeBytes?: number; upstreamUrl?: string; downloadUrl?: string; filename?: string };
    delta?: { sizeBytes?: number; sha256?: string; upstreamUrl?: string; downloadUrl?: string; filename?: string };
  };
} | null> {
  if (typeof window === 'undefined') return null;
  try {
    const res = await fetch(`/api/app-update/latest?t=${Date.now()}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || !data.ok || !Number.isFinite(Number(data.versionCode)) || !data.versionName) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export async function checkForLightweightUpdate(): Promise<{
  ok: boolean;
  current: AppVersionInfo;
  evaluation?: UpdateEvaluation;
  error?: string;
}> {
  const current = await getInstalledVersionInfo();
  if (isWebRuntime()) {
    return {
      ok: true,
      current,
      evaluation: {
        status: 'up_to_date',
        latestVersionCode: current.effectiveVersionCode || APP_VERSION_CODE_BASELINE,
        latestVersionName: current.effectiveVersionName || APP_VERSION_NAME,
        deltaBytes: 0,
        deltaUrl: '',
        deltaSha256: '',
        fullApkUrl: '',
        fullApkBytes: 0,
        source: 'manifest',
        message: 'هذه النسخة تتحدث تلقائيًا عند تحديث الصفحة.',
      },
    };
  }
  const effectiveCurrentCode =
    current.effectiveVersionCode > 0 ? current.effectiveVersionCode : APP_VERSION_CODE_BASELINE;

  // 1. Check Firebase Firestore live update channel first (supports owner mandatory flag & custom notes)
  const firebaseDoc = await fetchFirebaseAppUpdateConfig();
  let firebaseEval: UpdateEvaluation | null = null;
  if (firebaseDoc) {
    firebaseEval = evaluateFirebaseAppUpdate(current, firebaseDoc);
    if (firebaseEval.status !== 'up_to_date') {
      return {
        ok: true,
        current,
        evaluation: firebaseEval,
      };
    }
  }

  // 2. Check our server-side Express proxy (works reliably on web, PWA, desktop & Android with ZERO CORS errors)
  const proxyData = await fetchServerUpdateProxy();
  if (proxyData) {
    const latestCode = Math.round(Number(proxyData.versionCode));
    const latestName = String(proxyData.versionName).trim().slice(0, 40);
    const minNativeCode =
      typeof proxyData.minNativeVersionCode === 'number' && Number.isFinite(proxyData.minNativeVersionCode)
        ? Math.round(proxyData.minNativeVersionCode)
        : APP_VERSION_CODE_BASELINE;
    const deltaBytes = Number(proxyData.assets?.delta?.sizeBytes || 0);
    const deltaSha256 = String(proxyData.assets?.delta?.sha256 || '').trim();
    const fullApkBytes = Number(proxyData.assets?.android?.sizeBytes || 0);
    const isNative = isDeltaUpdaterSupported();
    const originBase = typeof window !== 'undefined' ? window.location.origin : '';
    const fullApkUrl = isNative
      ? sanitizeHttpsUrl(proxyData.assets?.android?.upstreamUrl) ||
        `${PUBLIC_RELEASES_BASE_URL}/FareedHusseinQuran.apk`
      : `${originBase}/api/app-update/download/android`;
    const deltaUrl = isNative
      ? sanitizeHttpsUrl(proxyData.assets?.delta?.upstreamUrl) ||
        `${PUBLIC_RELEASES_BASE_URL}/FareedHusseinQuran-delta-web.zip`
      : `${originBase}/api/app-update/download/delta`;

    let status: UpdateEvaluation['status'] = 'up_to_date';
    let message = 'أنت تستخدم أحدث نسخة متاحة بالفعل.';
    if (latestCode > effectiveCurrentCode) {
      if (current.nativeVersionCode > 0 && current.nativeVersionCode < minNativeCode) {
        status = 'full_apk_required';
        message = `يتوفر إصدار جديد (${latestName}) يتطلب تنزيل الحزمة الكاملة لتحديث المكونات الأساسية.`;
      } else {
        status = 'delta_available';
        message = deltaBytes > 0
          ? `يتوفر تحديث جديد (${latestName} · ${formatMegabytes(deltaBytes)} م.ب) جاهز للتثبيت المباشر.`
          : `يتوفر تحديث جديد (${latestName}) جاهز للتثبيت المباشر داخل التطبيق.`;
      }
    }

    const proxyEval: UpdateEvaluation = {
      status,
      latestVersionCode: latestCode,
      latestVersionName: latestName,
      deltaBytes: Number.isFinite(deltaBytes) && deltaBytes > 0 ? deltaBytes : 0,
      deltaUrl,
      deltaSha256,
      fullApkUrl,
      fullApkBytes: Number.isFinite(fullApkBytes) && fullApkBytes > 0 ? fullApkBytes : 0,
      releaseNotes: proxyData.releaseNotes ? String(proxyData.releaseNotes).trim().slice(0, 800) : undefined,
      source: 'proxy',
      message,
    };

    if (proxyEval.status !== 'up_to_date') {
      return { ok: true, current, evaluation: proxyEval };
    }
    return { ok: true, current, evaluation: firebaseEval || proxyEval };
  }

  // 3. Direct release manifest fallback on native Android (bypasses web CORS)
  if (isDeltaUpdaterSupported()) {
    const candidates = [`${PUBLIC_RELEASES_BASE_URL}/update-manifest.json?t=${Date.now()}`];
    for (const url of candidates) {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) continue;
        const manifest = (await res.json()) as UpdateManifest;
        if (!manifest || !Number.isFinite(manifest.versionCode)) continue;
        const manifestEval = evaluateAppUpdate(current, manifest);
        if (manifestEval.status !== 'up_to_date') {
          return {
            ok: true,
            current,
            evaluation: manifestEval,
          };
        }
        return {
          ok: true,
          current,
          evaluation: firebaseEval || manifestEval,
        };
      } catch {
        // Try next candidate
      }
    }
  }

  // If Firebase responded with up_to_date even when proxy/releases weren't reachable, succeed cleanly!
  if (firebaseEval) {
    return {
      ok: true,
      current,
      evaluation: firebaseEval,
    };
  }

  return {
    ok: false,
    current,
    error: 'تعذر الوصول لخدمة التحديثات الآن — تأكد من الاتصال بالإنترنت ثم حاول مجددًا.',
  };
}

export function shouldNotifyForAppUpdate(versionCode: number): boolean {
  if (typeof window === 'undefined' || !Number.isFinite(versionCode) || versionCode <= 0) {
    return false;
  }
  try {
    const lastNotified = Number(window.localStorage.getItem(LAST_NOTIFIED_UPDATE_KEY) || 0);
    return versionCode > lastNotified;
  } catch {
    return true;
  }
}

export function markAppUpdateNotified(versionCode: number): void {
  if (typeof window === 'undefined' || !Number.isFinite(versionCode) || versionCode <= 0) return;
  try {
    window.localStorage.setItem(LAST_NOTIFIED_UPDATE_KEY, String(Math.round(versionCode)));
  } catch {
    // ignore storage quota errors
  }
}

export async function canRequestInstallPackages(): Promise<boolean> {
  if (!isDeltaUpdaterSupported()) return true;
  try {
    const res = await DeltaUpdate.canRequestInstallPackages();
    return Boolean(res?.allowed);
  } catch {
    return false;
  }
}

export async function openInstallPermissionSettings(): Promise<boolean> {
  if (!isDeltaUpdaterSupported()) return false;
  try {
    const res = await DeltaUpdate.openInstallPermissionSettings();
    return Boolean(res?.opened);
  } catch {
    return false;
  }
}

export async function restartInstalledApp(): Promise<boolean> {
  if (!isDeltaUpdaterSupported()) {
    if (typeof window !== 'undefined') window.location.reload();
    return true;
  }
  try {
    const res = await DeltaUpdate.restartApp();
    return Boolean(res?.ok);
  } catch {
    return false;
  }
}

export async function downloadAndInstallFullApk(
  evaluation: UpdateEvaluation,
  onProgress?: (event: DeltaProgressEvent) => void
): Promise<{ ok: boolean; needsPermission?: boolean; message: string }> {
  if (!isDeltaUpdaterSupported()) {
    return {
      ok: false,
      message: 'التثبيت المباشر مخصص لتطبيق أندرويد. يمكنك تنزيل الحزمة من صفحة التنزيل.',
    };
  }
  const allowed = await canRequestInstallPackages();
  if (!allowed) {
    return {
      ok: false,
      needsPermission: true,
      message: 'اسمح للتطبيق أولًا بتثبيت التطبيقات من هذا المصدر لإتمام التحديث تلقائيًا.',
    };
  }

  let sub: { remove: () => Promise<void> } | null = null;
  try {
    if (onProgress) {
      sub = await DeltaUpdate.addListener('deltaProgress', onProgress);
    }
    const res = await DeltaUpdate.downloadAndInstallApk({
      downloadUrl: evaluation.fullApkUrl,
      versionCode: evaluation.latestVersionCode,
      versionName: evaluation.latestVersionName,
    });
    if (res?.needsPermission) {
      return {
        ok: false,
        needsPermission: true,
        message: 'اسمح للتطبيق بتثبيت التطبيقات من هذا المصدر ثم أعد المحاولة.',
      };
    }
    return {
      ok: Boolean(res?.ok),
      message: res?.ok
        ? 'تم تنزيل التحديث وفتح التثبيت مع إعادة التشغيل التلقائي بعد الإتمام.'
        : 'تعذّر بدء تثبيت الحزمة الكاملة.',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'تعذّر تنزيل التحديث الكامل.';
    return { ok: false, message: msg };
  } finally {
    if (sub) {
      await sub.remove().catch(() => {});
    }
  }
}

export async function installLightweightDeltaUpdate(
  evaluation: UpdateEvaluation,
  onProgress?: (event: DeltaProgressEvent) => void
): Promise<{ ok: boolean; message: string }> {
  if (!isDeltaUpdaterSupported()) {
    return {
      ok: false,
      message: 'التحديث الخفيف المباشر مخصص لتطبيق أندرويد. على الويب يكفي تحديث الصفحة.',
    };
  }
  let sub: { remove: () => Promise<void> } | null = null;
  try {
    if (onProgress) {
      sub = await DeltaUpdate.addListener('deltaProgress', onProgress);
    }
    const res = await DeltaUpdate.applyDeltaUpdate({
      downloadUrl: evaluation.deltaUrl,
      sha256: evaluation.deltaSha256,
      versionCode: evaluation.latestVersionCode,
      versionName: evaluation.latestVersionName,
    });
    return {
      ok: Boolean(res?.ok),
      message: 'تم تثبيت التحديث بنجاح وجارٍ إعادة تشغيل التطبيق تلقائيًا.',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'تعذر تثبيت التحديث الخفيف.';
    return { ok: false, message: msg };
  } finally {
    if (sub) {
      await sub.remove().catch(() => {});
    }
  }
}
