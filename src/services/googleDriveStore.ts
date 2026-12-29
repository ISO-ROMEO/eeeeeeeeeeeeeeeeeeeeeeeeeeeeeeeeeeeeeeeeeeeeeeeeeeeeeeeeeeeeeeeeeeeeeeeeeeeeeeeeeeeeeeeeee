import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { isNativePlatform } from '../platform';
import { auth, NativeGoogleAuth } from './firebase';
import { notifyUploadProgress } from './notificationPlanner';

export const GOOGLE_DRIVE_SCOPES = ['https://www.googleapis.com/auth/drive.file'] as const;
export const GOOGLE_DRIVE_STORAGE_PREFIX = 'gdrive:';
export const GOOGLE_DRIVE_FOLDER_NAME = 'FareedHusseinRecitations';
export const GOOGLE_DRIVE_REELS_FOLDER_NAME = 'FareedHusseinMishkah';
export const MAX_DRIVE_AUDIO_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB safety cap (chunked resumable)
export const MAX_DRIVE_VIDEO_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB safety cap (chunked resumable)
export const MAX_DRIVE_IMAGE_BYTES = 50 * 1024 * 1024; // 50 MB safety cap
export const DRIVE_RESUMABLE_CHUNK_BYTES = 8 * 1024 * 1024; // 8 MB (multiple of 256 KiB per Drive v3 spec)
const MAX_CHUNK_RETRIES = 3;

export function formatByteLimitArabic(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) {
    const gb = bytes / (1024 * 1024 * 1024);
    return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} جيجابايت`;
  }
  return `${Math.round(bytes / (1024 * 1024))} ميجابايت`;
}

/**
 * Parses a Google Drive resumable upload `Range` header (e.g. `bytes=0-8388607`)
 * and returns the next byte offset to upload, or null if absent/invalid.
 */
export function parseDriveRangeHeaderOffset(rangeHeader: string | null | undefined): number | null {
  if (!rangeHeader || typeof rangeHeader !== 'string') return null;
  const match = rangeHeader.match(/bytes\s*=\s*\d+\s*-\s*(\d+)/i);
  if (!match?.[1]) return null;
  const endByte = Number(match[1]);
  if (!Number.isFinite(endByte) || endByte < 0) return null;
  return endByte + 1;
}

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client';
const DRIVE_META_STORAGE_KEY = 'fareed_gdrive_meta_v1'; // Non-secret metadata ONLY (never stores access tokens)
const TOKEN_SAFETY_BUFFER_MS = 60_000;

interface StoredDriveMeta {
  email: string;
  folderId?: string | null;
  connectedAt: number;
}

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: {
    prompt?: string;
    hint?: string;
    login_hint?: string;
  }) => void;
}

interface GoogleGisWindow {
  google?: {
    accounts?: {
      oauth2?: {
        initTokenClient: (config: {
          client_id: string;
          scope: string;
          callback: (resp: GisTokenResponse) => void;
          error_callback?: (err: { type?: string; message?: string }) => void;
        }) => GisTokenClient;
        revoke?: (token: string, done?: () => void) => void;
      };
    };
  };
}

export interface GoogleDriveConnectionState {
  connected: boolean;
  email: string | null;
  rememberedEmail: string | null;
  needsReconnect: boolean;
  expiresAt: number | null;
}

export interface GoogleDriveUploadProgress {
  percent: number;
  uploadedBytes: number;
  totalBytes: number;
}

export interface GoogleDriveUploadResult {
  fileId: string;
  fileName: string;
  audioUrl: string;
  storagePath: string;
  totalBytes: number;
  mimeType: string;
}

export interface GoogleDriveFileItem {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  modifiedTime: string;
  webViewLink?: string;
}

export interface ConnectGoogleDriveOptions {
  /** Force account picker so the user can choose a different Gmail for Drive. */
  switchAccount?: boolean;
  /** Attempt non-interactive renewal without showing UI (best-effort on reload). */
  silent?: boolean;
}

// Strictly in-memory token cache (never stored in localStorage or sessionStorage).
let cachedDriveAccessToken: string | null = null;
let cachedDriveTokenExpiresAt: number | null = null;
let cachedDriveEmail: string | null = null;
let cachedFolderId: string | null = null;
const cachedFolderIdsByName = new Map<string, string>();
let authListenerAttached = false;
let gisLoadPromise: Promise<boolean> | null = null;
let autoRefreshTimer: number | null = null;
let silentAttemptedThisPage = false;

const stateListeners = new Set<(state: GoogleDriveConnectionState) => void>();

function readStoredDriveMeta(): StoredDriveMeta | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(DRIVE_META_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredDriveMeta>;
    if (!parsed || typeof parsed.email !== 'string' || !parsed.email.includes('@')) {
      return null;
    }
    return {
      email: parsed.email.trim(),
      folderId: typeof parsed.folderId === 'string' && parsed.folderId.trim() ? parsed.folderId.trim() : null,
      connectedAt: typeof parsed.connectedAt === 'number' ? parsed.connectedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

function writeStoredDriveMeta(meta: StoredDriveMeta | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (!meta) {
      window.localStorage.removeItem(DRIVE_META_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(
      DRIVE_META_STORAGE_KEY,
      JSON.stringify({
        email: meta.email.trim(),
        folderId: meta.folderId || null,
        connectedAt: meta.connectedAt || Date.now(),
      })
    );
  } catch {
    // Ignore storage errors in restricted WebViews
  }
}

function isTokenUsable(): boolean {
  if (!cachedDriveAccessToken) return false;
  if (cachedDriveTokenExpiresAt && Date.now() >= cachedDriveTokenExpiresAt - TOKEN_SAFETY_BUFFER_MS) {
    return false;
  }
  return true;
}

function clearAutoRefreshTimer(): void {
  if (autoRefreshTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(autoRefreshTimer);
    autoRefreshTimer = null;
  }
}

function scheduleSilentRefresh(): void {
  clearAutoRefreshTimer();
  if (typeof window === 'undefined' || !cachedDriveTokenExpiresAt) return;
  const delayMs = Math.max(30_000, cachedDriveTokenExpiresAt - Date.now() - 120_000);
  autoRefreshTimer = window.setTimeout(() => {
    void attemptSilentGoogleDriveReconnect();
  }, delayMs);
}

function emitConnectionState(): void {
  const snapshot = getGoogleDriveConnectionState();
  for (const listener of stateListeners) {
    listener(snapshot);
  }
}

function setInMemoryDriveSession(params: {
  accessToken: string;
  email: string | null;
  expiresInSec?: number;
  folderId?: string | null;
}): void {
  cachedDriveAccessToken = params.accessToken;
  const ttlSec =
    typeof params.expiresInSec === 'number' && Number.isFinite(params.expiresInSec) && params.expiresInSec > 0
      ? params.expiresInSec
      : 3500;
  cachedDriveTokenExpiresAt = Date.now() + ttlSec * 1000;

  const existingMeta = readStoredDriveMeta();
  const previousEmail = (cachedDriveEmail || existingMeta?.email || '').trim().toLowerCase();
  const resolvedEmail = (params.email || existingMeta?.email || '').trim() || null;
  const switchedAccount = Boolean(
    previousEmail && resolvedEmail && previousEmail !== resolvedEmail.toLowerCase()
  );

  // Clear cached Drive folder IDs whenever the connected Gmail account changes
  // so uploads never send Account A's folderId while authenticated as Account B.
  if (switchedAccount) {
    cachedFolderId = null;
    cachedFolderIdsByName.clear();
  }

  cachedDriveEmail = resolvedEmail;
  if (params.folderId !== undefined) {
    cachedFolderId = params.folderId;
  } else if (
    !switchedAccount &&
    !cachedFolderId &&
    existingMeta?.email &&
    resolvedEmail &&
    existingMeta.email.toLowerCase() === resolvedEmail.toLowerCase() &&
    existingMeta.folderId
  ) {
    cachedFolderId = existingMeta.folderId;
  }

  if (resolvedEmail) {
    writeStoredDriveMeta({
      email: resolvedEmail,
      folderId: cachedFolderId,
      connectedAt: Date.now(),
    });
  }

  scheduleSilentRefresh();
  emitConnectionState();
}

function clearInMemoryDriveSession(options?: { forgetAccount?: boolean }): void {
  clearAutoRefreshTimer();
  cachedDriveAccessToken = null;
  cachedDriveTokenExpiresAt = null;
  if (options?.forgetAccount) {
    cachedDriveEmail = null;
    cachedFolderId = null;
    cachedFolderIdsByName.clear();
    writeStoredDriveMeta(null);
  }
  emitConnectionState();
}

export function initGoogleDriveAuthObserver(): void {
  if (typeof window === 'undefined') return;
  if (!cachedDriveEmail) {
    const meta = readStoredDriveMeta();
    if (meta) {
      cachedDriveEmail = meta.email;
      cachedFolderId = meta.folderId || null;
    }
  }
  if (authListenerAttached) return;
  authListenerAttached = true;
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      // Only clear the in-memory token on sign-out; forget metadata only on explicit disconnect
      clearInMemoryDriveSession({ forgetAccount: false });
    }
  });
}

export function subscribeGoogleDriveConnection(
  listener: (state: GoogleDriveConnectionState) => void
): () => void {
  initGoogleDriveAuthObserver();
  stateListeners.add(listener);
  listener(getGoogleDriveConnectionState());
  return () => {
    stateListeners.delete(listener);
  };
}

export function getGoogleDriveConnectionState(): GoogleDriveConnectionState {
  const meta = readStoredDriveMeta();
  const rememberedEmail = cachedDriveEmail || meta?.email || null;
  const connected = isTokenUsable();
  return {
    connected,
    email: connected ? rememberedEmail : null,
    rememberedEmail,
    needsReconnect: !connected && Boolean(rememberedEmail),
    expiresAt: connected ? cachedDriveTokenExpiresAt : null,
  };
}

export function getGoogleDriveAccessToken(): string | null {
  return isTokenUsable() ? cachedDriveAccessToken : null;
}

export function isGoogleDriveStoragePath(raw?: string | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  return raw.trim().startsWith(GOOGLE_DRIVE_STORAGE_PREFIX);
}

export function isGoogleDriveUrl(raw?: string | null): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  return /^https:\/\/(?:drive\.google\.com|drive\.usercontent\.google\.com|docs\.google\.com)\//i.test(trimmed);
}

export function isGoogleDriveAudio(urlOrPath?: string | null): boolean {
  return Boolean(extractGoogleDriveFileId(urlOrPath));
}

export function makeGoogleDriveStoragePath(fileId: string): string {
  return `${GOOGLE_DRIVE_STORAGE_PREFIX}${fileId.trim()}`;
}

export function buildGoogleDriveStreamUrl(fileId: string): string {
  const clean = encodeURIComponent(fileId.trim());
  return `https://drive.usercontent.google.com/download?id=${clean}&export=download&confirm=t`;
}

export function buildGoogleDriveLegacyStreamUrl(fileId: string): string {
  const clean = encodeURIComponent(fileId.trim());
  return `https://drive.google.com/uc?export=download&confirm=t&id=${clean}`;
}

export function buildGoogleDriveImageUrl(fileId: string, width = 1080): string {
  const clean = encodeURIComponent(fileId.trim());
  const safeWidth = Math.max(200, Math.min(2048, Math.round(width)));
  return `https://drive.google.com/thumbnail?id=${clean}&sz=w${safeWidth}`;
}

export function buildGoogleDrivePreviewEmbedUrl(fileId: string): string {
  const clean = encodeURIComponent(fileId.trim());
  return `https://drive.google.com/file/d/${clean}/preview`;
}

export function buildGoogleDriveViewUrl(fileId: string): string {
  const clean = encodeURIComponent(fileId.trim());
  return `https://drive.google.com/file/d/${clean}/view`;
}

export function resolveGoogleDriveThumbnailUrl(rawUrlOrPath?: string | null, width = 1080): string {
  if (!rawUrlOrPath || typeof rawUrlOrPath !== 'string') return '';
  const fileId = extractGoogleDriveFileId(rawUrlOrPath);
  if (fileId) return buildGoogleDriveImageUrl(fileId, width);
  return rawUrlOrPath;
}

function getConfiguredMediaApiBase(): string {
  try {
    const raw = (import.meta.env?.VITE_MEDIA_API_BASE as string | undefined) || '';
    return raw.trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export function buildGoogleDriveProxyStreamUrl(
  fileId: string,
  kind?: 'audio' | 'video' | 'image'
): string {
  const clean = encodeURIComponent(fileId.trim());
  const base = getConfiguredMediaApiBase();
  const suffix = kind ? `?kind=${encodeURIComponent(kind)}` : '';
  return `${base}/api/gdrive/stream/${clean}${suffix}`;
}

export function canUseSameOriginDriveProxy(): boolean {
  if (getConfiguredMediaApiBase()) return true;
  if (typeof window === 'undefined') return false;
  const { protocol, hostname } = window.location;
  if (protocol !== 'http:' && protocol !== 'https:') return false;
  if (/\.github\.io$/i.test(hostname)) return false;
  if (hostname === 'localhost' && window.location.port === '') return false;
  return true;
}

export function getGoogleDrivePlaybackCandidates(
  rawUrlOrPath: string,
  kind?: 'audio' | 'video' | 'image'
): string[] {
  const fileId = extractGoogleDriveFileId(rawUrlOrPath);
  if (!fileId) return rawUrlOrPath ? [rawUrlOrPath] : [];
  const candidates: string[] = [];
  if (canUseSameOriginDriveProxy()) {
    candidates.push(buildGoogleDriveProxyStreamUrl(fileId, kind));
  }
  candidates.push(buildGoogleDriveStreamUrl(fileId));
  candidates.push(buildGoogleDriveLegacyStreamUrl(fileId));
  return Array.from(new Set(candidates));
}

export async function fetchGoogleDriveAudioBlob(
  fileId: string,
  opts?: { onProgress?: (percent: number) => void; signal?: AbortSignal }
): Promise<Blob | null> {
  const cleanId = extractGoogleDriveFileId(fileId) || fileId.trim();
  if (!/^[a-zA-Z0-9_-]{10,120}$/.test(cleanId)) return null;

  // Prefer active authenticated Drive API download (CORS-safe even on static/APK builds)
  const token = getGoogleDriveAccessToken();
  const attempts: Array<{ url: string; headers?: Record<string, string> }> = [];
  if (canUseSameOriginDriveProxy()) {
    attempts.push({ url: buildGoogleDriveProxyStreamUrl(cleanId) });
  }
  if (token) {
    attempts.push({
      url: `${DRIVE_API_BASE}/files/${encodeURIComponent(cleanId)}?alt=media`,
      headers: { Authorization: `Bearer ${token}` },
    });
  }
  attempts.push({ url: buildGoogleDriveStreamUrl(cleanId) });
  attempts.push({ url: buildGoogleDriveLegacyStreamUrl(cleanId) });

  for (const attempt of attempts) {
    if (opts?.signal?.aborted) throw new Error('تم إلغاء التحميل.');
    try {
      const resp = await fetch(attempt.url, {
        headers: attempt.headers,
        signal: opts?.signal,
      });
      if (!resp.ok) continue;
      const rawType = (resp.headers.get('content-type') || '').toLowerCase();
      if (rawType.includes('text/html') || rawType.includes('application/json')) {
        continue;
      }
      const total = Number(resp.headers.get('content-length') || 0);
      const reader = resp.body?.getReader();
      const chunks: Uint8Array[] = [];
      let loaded = 0;
      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            loaded += value.byteLength;
            if (total > 0) {
              opts?.onProgress?.(Math.min(96, Math.round((loaded / total) * 90) + 5));
            }
          }
        }
      } else {
        const buf = new Uint8Array(await resp.arrayBuffer());
        chunks.push(buf);
        loaded = buf.byteLength;
      }
      if (loaded < 1024) {
        chunks.length = 0;
        continue;
      }
      const mime = rawType.startsWith('audio/')
        ? rawType.includes('mp3')
          ? 'audio/mpeg'
          : rawType.split(';')[0].trim()
        : 'audio/mpeg';
      const blob = new Blob(chunks as BlobPart[], { type: mime });
      chunks.length = 0;
      opts?.onProgress?.(100);
      return blob;
    } catch (err) {
      if (opts?.signal?.aborted) throw err;
    }
  }
  return null;
}

export function extractGoogleDriveFileId(urlOrPath?: string | null): string | null {
  if (!urlOrPath || typeof urlOrPath !== 'string') return null;
  const trimmed = urlOrPath.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith(GOOGLE_DRIVE_STORAGE_PREFIX)) {
    const id = trimmed.slice(GOOGLE_DRIVE_STORAGE_PREFIX.length).split(/[/?#]/)[0].trim();
    return /^[a-zA-Z0-9_-]{10,120}$/.test(id) ? id : null;
  }

  if (isGoogleDriveUrl(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const idParam = parsed.searchParams.get('id');
      if (idParam && /^[a-zA-Z0-9_-]{10,120}$/.test(idParam)) {
        return idParam;
      }
      const pathMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]{10,120})/);
      if (pathMatch?.[1]) {
        return pathMatch[1];
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function sanitizeDriveAudioFilename(surahNumber: number, rawName: string): string {
  const padded = String(Math.max(1, Math.min(114, Math.floor(surahNumber)))).padStart(3, '0');
  const base = rawName.trim().split(/[/\\]/).pop() || 'recitation.mp3';
  const extMatch = base.match(/\.(mp3|m4a|aac|ogg|opus|wav|webm)$/i);
  const ext = (extMatch?.[1] || 'mp3').toLowerCase();
  const stamp = Date.now();
  return `surah-${padded}-${stamp}.${ext}`;
}

function inferDriveMimeType(
  file: File | Blob,
  filename = '',
  kind: 'audio' | 'video' | 'image' = 'audio'
): string {
  if (kind === 'video') {
    if (file.type && file.type.startsWith('video/')) return file.type;
    const name = (filename || (file instanceof File ? file.name : '')).toLowerCase();
    if (name.endsWith('.webm')) return 'video/webm';
    if (name.endsWith('.mov')) return 'video/quicktime';
    if (name.endsWith('.m4v') || name.endsWith('.mp4')) return 'video/mp4';
    return 'video/mp4';
  }
  if (kind === 'image') {
    if (file.type && file.type.startsWith('image/')) return file.type;
    const name = (filename || (file instanceof File ? file.name : '')).toLowerCase();
    if (name.endsWith('.png')) return 'image/png';
    if (name.endsWith('.webp')) return 'image/webp';
    if (name.endsWith('.avif')) return 'image/avif';
    return 'image/jpeg';
  }
  if (file.type && file.type.startsWith('audio/')) return file.type;
  const name = (filename || (file instanceof File ? file.name : '')).toLowerCase();
  if (name.endsWith('.m4a') || name.endsWith('.mp4')) return 'audio/mp4';
  if (name.endsWith('.aac')) return 'audio/aac';
  if (name.endsWith('.ogg') || name.endsWith('.opus')) return 'audio/ogg';
  if (name.endsWith('.wav')) return 'audio/wav';
  if (name.endsWith('.webm')) return 'audio/webm';
  return 'audio/mpeg';
}

function sanitizeDriveGenericFilename(
  rawName: string,
  kind: 'video' | 'image'
): string {
  const base = rawName.trim().split(/[/\\]/).pop() || (kind === 'video' ? 'reel.mp4' : 'cover.jpg');
  const extMatch =
    kind === 'video'
      ? base.match(/\.(mp4|webm|mov|m4v)$/i)
      : base.match(/\.(jpg|jpeg|png|webp|avif)$/i);
  const ext = (extMatch?.[1] || (kind === 'video' ? 'mp4' : 'jpg')).toLowerCase();
  return `mishkah-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
}

function createAuthExpiredError(): Error {
  const err = new Error(
    'انتهت صلاحية جلسة التخزين السحابي. اضغط على «تجديد الربط» ثم أعد المحاولة.'
  ) as Error & { status?: number };
  err.status = 401;
  return err;
}

function getCurrentHostLabel(): string {
  try {
    return typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'هذا النطاق';
  } catch {
    return 'هذا النطاق';
  }
}

function formatDriveConnectError(err: unknown): Error {
  const code = String((err as { code?: string })?.code || '');
  const message = String((err as { message?: string })?.message || '');
  const host = getCurrentHostLabel();

  if (code === 'auth/unauthorized-domain') {
    return new Error(
      `النطاق (${host}) غير مضاف بعد ضمن النطاقات المصرح بها في إعدادات الدخول. أضفه ثم أعد المحاولة.`
    );
  }
  if (code === 'auth/popup-blocked' || /popup_failed_to_open/i.test(message)) {
    return new Error(
      'المتصفح منع نافذة الربط. اسمح بالنوافذ المنبثقة لهذا الموقع ثم أعد المحاولة، أو استخدم «رفع مباشر مجاني».'
    );
  }
  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    code === 'auth/user-cancelled' ||
    code === 'CANCELLED'
  ) {
    return new Error('تم إلغاء الربط السحابي قبل إتمام الموافقة.');
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return new Error(
      'هذا البريد مسجل بطريقة دخول أخرى داخل التطبيق. افتح الربط مرة أخرى أو اختر الحساب من النافذة.'
    );
  }
  if (code === 'auth/operation-not-supported-in-this-environment') {
    return new Error(
      'الربط عبر النافذة غير مدعوم داخل هذا المتصفح الداخلي؛ افتح الاستوديو من المتصفح الرئيسي أو استخدم الرفع المباشر المجاني.'
    );
  }
  if (code === 'auth/web-storage-unsupported') {
    return new Error(
      'المتصفح يمنع تخزين الجلسات أو ملفات تعريف الارتباط للطرف الثالث. فعّل الكوكيز لهذا الموقع أو جرّب متصفح Chrome الرئيسي.'
    );
  }
  if (code === 'auth/network-request-failed' || code === 'NETWORK_ERROR') {
    return new Error(
      'تعذر الاتصال بخدمة التخزين السحابي (تحقق من الإنترنت أو مانع الإعلانات/الـ VPN) ثم أعد المحاولة.'
    );
  }
  if (code === 'DEVELOPER_ERROR') {
    return new Error(
      'يلزم تحديث بصمات توقيع تطبيق الأندرويد في إعدادات الربط السحابي ثم إعادة المحاولة.'
    );
  }
  if (code === 'PLAY_SERVICES_UNAVAILABLE') {
    return new Error(
      'خدمات النظام غير متوفرة أو تحتاج إلى تحديث على هذا الجهاز؛ يمكنك استخدام «رفع مباشر مجاني» مؤقتًا.'
    );
  }
  if (message && /[\u0600-\u06FF]/.test(message)) {
    return err instanceof Error ? err : new Error(message);
  }
  return new Error(
    `تعذر إتمام الربط السحابي (${code || message || 'خطأ غير متوقع'}). تأكد من إعدادات النطاق (${host}) ثم أعد المحاولة.`
  );
}

async function fetchGoogleAccountEmail(accessToken: string): Promise<string | null> {
  try {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.ok) {
      const info = (await res.json()) as { email?: string };
      if (info.email && info.email.includes('@')) {
        return info.email.trim();
      }
    }
  } catch {
    // Non-fatal; Drive About API fallback below
  }
  try {
    const res = await fetch(`${DRIVE_API_BASE}/about?fields=user(emailAddress)`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.ok) {
      const info = (await res.json()) as { user?: { emailAddress?: string } };
      if (info.user?.emailAddress && info.user.emailAddress.includes('@')) {
        return info.user.emailAddress.trim();
      }
    }
  } catch {
    // Non-fatal
  }
  return null;
}

function loadGoogleGisScript(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false);
  }
  const win = window as unknown as GoogleGisWindow;
  if (win.google?.accounts?.oauth2?.initTokenClient) {
    return Promise.resolve(true);
  }
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SCRIPT_URL}"]`);
    if (existing) {
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        if (!ok) gisLoadPromise = null;
        resolve(ok);
      };
      existing.addEventListener(
        'load',
        () => finish(Boolean((window as unknown as GoogleGisWindow).google?.accounts?.oauth2?.initTokenClient)),
        { once: true }
      );
      existing.addEventListener('error', () => finish(false), { once: true });
      window.setTimeout(
        () => finish(Boolean((window as unknown as GoogleGisWindow).google?.accounts?.oauth2?.initTokenClient)),
        5000
      );
      return;
    }

    const script = document.createElement('script');
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      const ready = Boolean((window as unknown as GoogleGisWindow).google?.accounts?.oauth2?.initTokenClient);
      if (!ready) gisLoadPromise = null;
      resolve(ready);
    };
    script.onerror = () => {
      gisLoadPromise = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

/**
 * Connects Google Drive via Google Identity Services (GIS) Token Client.
 * Keeps the user's existing Firebase Auth session untouched — so Drive can use
 * a completely separate Gmail account — and never triggers a full-page browser redirect.
 */
async function connectViaGisTokenClient(options: {
  prompt: '' | 'none' | 'select_account' | 'consent';
  hint?: string;
}): Promise<GoogleDriveConnectionState | null> {
  const clientId = ((firebaseConfig as { oAuthClientId?: string }).oAuthClientId || '').trim();
  if (!clientId) return null;

  const loaded = await loadGoogleGisScript();
  if (!loaded) return null;

  const oauth2 = (window as unknown as GoogleGisWindow).google?.accounts?.oauth2;
  if (!oauth2?.initTokenClient) return null;

  return new Promise<GoogleDriveConnectionState | null>((resolve, reject) => {
    let settled = false;
    const finishResolve = (val: GoogleDriveConnectionState | null) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const finishReject = (err: Error) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: GOOGLE_DRIVE_SCOPES.join(' '),
      callback: async (resp) => {
        if (resp.error || !resp.access_token) {
          if (options.prompt === 'none') {
            finishResolve(null);
            return;
          }
          if (resp.error === 'access_denied') {
            finishReject(new Error('تم إلغاء منح صلاحية التخزين السحابي.'));
            return;
          }
          if (
            resp.error === 'origin_mismatch' ||
            resp.error === 'invalid_origin' ||
            resp.error === 'redirect_uri_mismatch' ||
            resp.error === 'invalid_client'
          ) {
            finishReject(
              Object.assign(new Error(resp.error_description || resp.error), {
                code: 'GIS_FALLBACK_REQUIRED',
              })
            );
            return;
          }
          finishReject(
            new Error(resp.error_description || 'لم يتم الحصول على إذن الوصول إلى التخزين السحابي.')
          );
          return;
        }
        const email =
          (await fetchGoogleAccountEmail(resp.access_token)) || options.hint || readStoredDriveMeta()?.email || null;
        setInMemoryDriveSession({
          accessToken: resp.access_token,
          email,
          expiresInSec: Number(resp.expires_in) || 3500,
        });
        finishResolve(getGoogleDriveConnectionState());
      },
      error_callback: (err) => {
        if (options.prompt === 'none') {
          finishResolve(null);
          return;
        }
        const type = String(err?.type || '');
        if (type === 'popup_closed') {
          finishReject(new Error('تم إلغاء الربط السحابي قبل إتمام الموافقة.'));
          return;
        }
        if (type === 'popup_failed_to_open') {
          finishReject(
            Object.assign(new Error('popup_failed_to_open'), { code: 'auth/popup-blocked' })
          );
          return;
        }
        finishReject(
          Object.assign(new Error(err?.message || type || 'gis_error'), {
            code: 'GIS_FALLBACK_REQUIRED',
          })
        );
      },
    });

    try {
      const override: { prompt?: string; hint?: string } = {
        prompt: options.prompt,
      };
      if (options.hint) {
        override.hint = options.hint;
      }
      client.requestAccessToken(override);
    } catch (err) {
      if (options.prompt === 'none') {
        finishResolve(null);
        return;
      }
      finishReject(
        Object.assign(err instanceof Error ? err : new Error(String(err)), {
          code: 'GIS_FALLBACK_REQUIRED',
        })
      );
    }
  });
}

async function connectViaNativeAndroid(options: {
  interactive: boolean;
  emailHint?: string | null;
}): Promise<GoogleDriveConnectionState | null> {
  if (typeof NativeGoogleAuth.requestDriveAccessToken !== 'function') {
    return null;
  }
  const webClientId = ((firebaseConfig as { oAuthClientId?: string }).oAuthClientId || '').trim();
  try {
    const res = await NativeGoogleAuth.requestDriveAccessToken({
      webClientId,
      scope: GOOGLE_DRIVE_SCOPES[0],
      email: options.emailHint || undefined,
      interactive: options.interactive,
    });
    if (!res?.accessToken) {
      return null;
    }
    setInMemoryDriveSession({
      accessToken: res.accessToken,
      email: res.email || options.emailHint || null,
      expiresInSec: res.expiresInSec || 3300,
    });
    return getGoogleDriveConnectionState();
  } catch (err) {
    const code = String((err as { code?: string })?.code || '').toUpperCase();
    const msg = String((err as { message?: string })?.message || '').toLowerCase();
    const isUnimplemented =
      code === 'UNIMPLEMENTED' || code === 'UNAVAILABLE' || msg.includes('not implemented');
    if (isUnimplemented || !options.interactive) {
      return null;
    }
    throw formatDriveConnectError(err);
  }
}

async function connectViaFirebasePopup(options: {
  switchAccount?: boolean;
  emailHint?: string | null;
}): Promise<GoogleDriveConnectionState> {
  const driveProvider = new GoogleAuthProvider();
  for (const scope of GOOGLE_DRIVE_SCOPES) {
    driveProvider.addScope(scope);
  }
  const params: Record<string, string> = {};
  if (options.switchAccount) {
    params.prompt = 'select_account';
  } else if (options.emailHint) {
    params.login_hint = options.emailHint;
    params.prompt = '';
  } else {
    params.prompt = 'select_account';
  }
  driveProvider.setCustomParameters(params);

  try {
    const result = await signInWithPopup(auth, driveProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error(
        'لم يتم الحصول على إذن الوصول إلى التخزين السحابي. تأكد من الموافقة على صلاحية الملفات في نافذة الربط.'
      );
    }
    const email = result.user.email || options.emailHint || (await fetchGoogleAccountEmail(credential.accessToken));
    setInMemoryDriveSession({
      accessToken: credential.accessToken,
      email,
      expiresInSec: 3500,
    });
    return getGoogleDriveConnectionState();
  } catch (err) {
    throw formatDriveConnectError(err);
  }
}

/**
 * Best-effort silent reconnect on page refresh / app relaunch.
 * Never opens a popup or redirects to a browser.
 */
export async function attemptSilentGoogleDriveReconnect(): Promise<GoogleDriveConnectionState> {
  initGoogleDriveAuthObserver();
  if (isTokenUsable()) return getGoogleDriveConnectionState();

  const meta = readStoredDriveMeta();
  if (!meta?.email) return getGoogleDriveConnectionState();

  if (isNativePlatform()) {
    try {
      const nativeState = await connectViaNativeAndroid({
        interactive: false,
        emailHint: meta.email,
      });
      if (nativeState?.connected) return nativeState;
    } catch {
      // Ignore silent failure
    }
    return getGoogleDriveConnectionState();
  }

  try {
    const gisState = await connectViaGisTokenClient({
      prompt: 'none',
      hint: meta.email,
    });
    if (gisState?.connected) return gisState;
  } catch {
    // Silent failure keeps rememberedEmail visible for 1-click reconnect
  }
  return getGoogleDriveConnectionState();
}

export async function runInitialSilentDriveRestoreOnce(): Promise<GoogleDriveConnectionState> {
  if (silentAttemptedThisPage) return getGoogleDriveConnectionState();
  silentAttemptedThisPage = true;
  return attemptSilentGoogleDriveReconnect();
}

async function ensureUsableAccessToken(): Promise<string> {
  if (isTokenUsable() && cachedDriveAccessToken) {
    return cachedDriveAccessToken;
  }
  const restored = await attemptSilentGoogleDriveReconnect();
  if (restored.connected && cachedDriveAccessToken) {
    return cachedDriveAccessToken;
  }
  const err = new Error(
    restored.rememberedEmail
      ? `انتهت الجلسة السحابية المؤقتة للحساب (${restored.rememberedEmail}). اضغط «تجديد الربط» للمتابعة.`
      : 'لم يتم ربط التخزين السحابي في هذه الجلسة بعد. اضغط على «ربط التخزين السحابي» أولًا.'
  ) as Error & { status?: number };
  err.status = 401;
  throw err;
}

async function driveFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = await ensureUsableAccessToken();
  const headers = new Headers(init.headers || {});
  headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) {
    clearInMemoryDriveSession({ forgetAccount: false });
    throw createAuthExpiredError();
  }
  return res;
}

/**
 * Connects the user's Google Drive without full-page browser redirects.
 * - On Android native: uses Play Services native account/Drive token flow (zero browser hop).
 * - On Web: prefers Google Identity Services (GIS) Token Client so the user's Firebase session
 *   is never overwritten and a separate Gmail account can be used for Drive.
 *   Falls back cleanly to Firebase signInWithPopup if GIS is unavailable or blocked.
 * - Never stores raw OAuth access tokens in localStorage or sessionStorage.
 */
export async function connectGoogleDrive(
  options: ConnectGoogleDriveOptions = {}
): Promise<GoogleDriveConnectionState> {
  initGoogleDriveAuthObserver();

  if (options.silent) {
    return attemptSilentGoogleDriveReconnect();
  }

  const rememberedEmail = options.switchAccount ? null : readStoredDriveMeta()?.email || null;

  // 1. Native Android Play Services flow (in-app dialog, zero external browser redirect)
  if (isNativePlatform()) {
    const nativeRes = await connectViaNativeAndroid({
      interactive: true,
      emailHint: rememberedEmail,
    });
    if (nativeRes) return nativeRes;

    throw new Error(
      'هذه النسخة المثبتة لا تحتوي بعد على الربط السحابي الداخلي. حدّث التطبيق لآخر إصدار أو استخدم خيار «رفع مباشر مجاني».'
    );
  }

  // 2. Web GIS Token Client (keeps Firebase user untouched, allows separate Gmail, supports silent refresh)
  try {
    const gisState = await connectViaGisTokenClient({
      prompt: options.switchAccount ? 'select_account' : rememberedEmail ? '' : 'select_account',
      hint: rememberedEmail || undefined,
    });
    if (gisState) return gisState;
  } catch (err) {
    const code = String((err as { code?: string })?.code || '');
    if (code !== 'GIS_FALLBACK_REQUIRED') {
      throw formatDriveConnectError(err);
    }
    // Fall back to Firebase signInWithPopup when GIS reports origin_mismatch/error
  }

  // 3. Fallback: Firebase Auth popup (works whenever domain is allowlisted in Firebase Console)
  return connectViaFirebasePopup({
    switchAccount: options.switchAccount,
    emailHint: rememberedEmail,
  });
}

export function disconnectGoogleDrive(): void {
  const token = cachedDriveAccessToken;
  if (token && typeof window !== 'undefined') {
    const revoke = (window as unknown as GoogleGisWindow).google?.accounts?.oauth2?.revoke;
    if (typeof revoke === 'function') {
      try {
        revoke(token, () => {});
      } catch {
        // Ignore revoke errors on disconnect
      }
    }
  }
  clearInMemoryDriveSession({ forgetAccount: true });
}

async function ensureDriveFolderByName(folderName: string): Promise<string> {
  const cachedForName = cachedFolderIdsByName.get(folderName);
  if (cachedForName) return cachedForName;
  if (folderName === GOOGLE_DRIVE_FOLDER_NAME && cachedFolderId) {
    cachedFolderIdsByName.set(folderName, cachedFolderId);
    return cachedFolderId;
  }

  const safeName = folderName.replace(/'/g, "\\'");
  const query = encodeURIComponent(
    `name = '${safeName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const searchRes = await driveFetch(
    `${DRIVE_API_BASE}/files?q=${query}&pageSize=1&fields=files(id,name)`
  );
  if (!searchRes.ok) {
    const txt = await searchRes.text().catch(() => '');
    throw new Error(
      describeDriveApiError(
        searchRes.status,
        txt,
        `تعذّر البحث عن مجلد (${folderName}) على التخزين السحابي`
      )
    );
  }
  const data = (await searchRes.json()) as { files?: Array<{ id?: string }> };
  const existingId = data.files?.[0]?.id;
  if (existingId) {
    cachedFolderIdsByName.set(folderName, existingId);
    if (folderName === GOOGLE_DRIVE_FOLDER_NAME) {
      cachedFolderId = existingId;
      const meta = readStoredDriveMeta();
      if (meta) writeStoredDriveMeta({ ...meta, folderId: existingId });
    }
    return existingId;
  }

  const createRes = await driveFetch(`${DRIVE_API_BASE}/files?fields=id`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  if (!createRes.ok) {
    const txt = await createRes.text().catch(() => '');
    throw new Error(
      describeDriveApiError(
        createRes.status,
        txt,
        `تعذّر إنشاء مجلد (${folderName}) على التخزين السحابي`
      )
    );
  }
  const created = (await createRes.json()) as { id?: string };
  if (!created.id) {
    throw new Error('تعذّر قراءة معرّف المجلد في التخزين السحابي.');
  }
  cachedFolderIdsByName.set(folderName, created.id);
  if (folderName === GOOGLE_DRIVE_FOLDER_NAME) {
    cachedFolderId = created.id;
    const meta = readStoredDriveMeta();
    if (meta) writeStoredDriveMeta({ ...meta, folderId: created.id });
  }
  return created.id;
}

async function ensureRecitationsFolder(): Promise<string> {
  return ensureDriveFolderByName(GOOGLE_DRIVE_FOLDER_NAME);
}

function invalidateDriveFolderCache(folderName: string): void {
  cachedFolderIdsByName.delete(folderName);
  if (folderName === GOOGLE_DRIVE_FOLDER_NAME) {
    cachedFolderId = null;
    const meta = readStoredDriveMeta();
    if (meta?.folderId) {
      writeStoredDriveMeta({ ...meta, folderId: null });
    }
  }
}

function extractDriveApiErrorReason(responseText: string): string {
  if (!responseText) return '';
  try {
    const parsed = JSON.parse(responseText) as {
      error?: {
        message?: string;
        errors?: Array<{ reason?: string; message?: string }>;
      };
    };
    const reason = parsed?.error?.errors?.[0]?.reason?.trim();
    if (reason) return reason;
    const msg = parsed?.error?.message?.trim();
    if (msg && msg.length <= 120) return msg;
  } catch {
    // Non-JSON response body
  }
  return '';
}

function describeDriveApiError(status: number, responseText: string, fallback: string): string {
  const txt = responseText || '';
  if (status === 403) {
    if (/accessNotConfigured|SERVICE_DISABLED/i.test(txt)) {
      return 'خدمة التخزين السحابي غير مفعّلة في إعدادات المشروع. فعّلها ثم أعد المحاولة.';
    }
    if (/storageQuotaExceeded|quotaExceeded/i.test(txt)) {
      return 'مساحة التخزين السحابي ممتلئة. وفّر مساحة ثم أعد المحاولة.';
    }
    if (/rateLimitExceeded|userRateLimitExceeded/i.test(txt)) {
      return 'تم تجاوز معدل الطلبات المؤقت على التخزين السحابي. انتظر قليلًا ثم أعد المحاولة.';
    }
    if (/insufficientPermissions|ACCESS_TOKEN_SCOPE_INSUFFICIENT|insufficientFilePermissions/i.test(txt)) {
      return 'صلاحية التخزين السحابي غير كافية. اضغط «تغيير الحساب / تجديد الربط» ووافق على صلاحية الملفات.';
    }
    if (/domainPolicy|cannotShareOutsideDomain|sharingNotAllowed/i.test(txt)) {
      return 'سياسة الحساب المؤسسي تمنع المشاركة العامة للروابط. استخدم حسابًا شخصيًا أو «رفع مباشر مجاني».';
    }
  }
  if (status === 404) {
    return 'المجلد أو الملف غير موجود في الحساب السحابي الحالي. أعد المحاولة ليتم إنشاؤه تلقائيًا.';
  }
  const detail = extractDriveApiErrorReason(txt);
  if (status === 400) {
    return `${fallback} — تأكد من سلامة الملف واسم المجلد (400${detail ? `: ${detail}` : ''}).`;
  }
  return `${fallback} (${status}${detail ? `: ${detail}` : ''}).`;
}

async function makeDriveFilePublicReadable(fileId: string): Promise<void> {
  const res = await driveFetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}/permissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'reader',
      type: 'anyone',
    }),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(
      describeDriveApiError(
        res.status,
        txt,
        'تم رفع الملف لكن تعذّر تفعيل رابط الاستماع العام للمستخدمين'
      )
    );
  }
}

/**
 * Lists real audio files stored inside the app's Google Drive folder (drive.file scope).
 * Auto-recovers once if a cached folder ID was deleted/trashed or belonged to another account.
 */
export async function listGoogleDriveRecitationFiles(): Promise<GoogleDriveFileItem[]> {
  let folderId = await ensureRecitationsFolder();
  let query = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
  let res = await driveFetch(
    `${DRIVE_API_BASE}/files?q=${query}&orderBy=modifiedTime desc&pageSize=100&fields=files(id,name,size,mimeType,modifiedTime,webViewLink)`
  );
  if (res.status === 404) {
    invalidateDriveFolderCache(GOOGLE_DRIVE_FOLDER_NAME);
    folderId = await ensureRecitationsFolder();
    query = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
    res = await driveFetch(
      `${DRIVE_API_BASE}/files?q=${query}&orderBy=modifiedTime desc&pageSize=100&fields=files(id,name,size,mimeType,modifiedTime,webViewLink)`
    );
  }
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(describeDriveApiError(res.status, txt, 'تعذّر قراءة قائمة ملفات التخزين السحابي'));
  }
  const data = (await res.json()) as {
    files?: Array<{
      id?: string;
      name?: string;
      size?: string;
      mimeType?: string;
      modifiedTime?: string;
      webViewLink?: string;
    }>;
  };
  return (data.files || [])
    .filter((f) => Boolean(f.id))
    .map((f) => ({
      id: String(f.id),
      name: String(f.name || 'ملف صوتي'),
      size: Number(f.size || 0),
      mimeType: String(f.mimeType || 'audio/mpeg'),
      modifiedTime: String(f.modifiedTime || ''),
      ...(f.webViewLink ? { webViewLink: f.webViewLink } : {}),
    }));
}

/**
 * Fast resumable upload for audio, video, or image files to the user's Google Drive
 * with real-time byte-level % progress and public read-only link permission.
 */
export async function uploadMediaFileToDrive(params: {
  file: File | Blob;
  kind: 'audio' | 'video' | 'image';
  folderName?: string;
  filename?: string;
  description?: string;
  onProgress?: (progress: GoogleDriveUploadProgress) => void;
  signal?: AbortSignal;
}): Promise<GoogleDriveUploadResult & { url: string; thumbnailUrl?: string }> {
  const { file, kind, onProgress, signal } = params;
  if (signal?.aborted) {
    throw new Error('تم إلغاء رفع الملف.');
  }
  if (!file || file.size <= 0) {
    throw new Error('الملف المختار فارغ أو غير صالح.');
  }
  const maxBytes =
    kind === 'image'
      ? MAX_DRIVE_IMAGE_BYTES
      : kind === 'video'
        ? MAX_DRIVE_VIDEO_BYTES
        : MAX_DRIVE_AUDIO_BYTES;
  if (file.size > maxBytes) {
    throw new Error(`حجم الملف يتجاوز الحد المسموح (${formatByteLimitArabic(maxBytes)}).`);
  }

  const rawName =
    params.filename ||
    (file instanceof File
      ? file.name
      : kind === 'video'
        ? 'reel.mp4'
        : kind === 'image'
          ? 'cover.jpg'
          : 'recitation.mp3');
  const cleanName =
    kind === 'audio' ? rawName : sanitizeDriveGenericFilename(rawName, kind);
  const mimeType = inferDriveMimeType(file, rawName, kind);
  const targetFolder =
    params.folderName ||
    (kind === 'audio' ? GOOGLE_DRIVE_FOLDER_NAME : GOOGLE_DRIVE_REELS_FOLDER_NAME);

  const openResumableSession = async (folderId: string): Promise<Response> =>
    driveFetch(`${DRIVE_UPLOAD_BASE}/files?uploadType=resumable&fields=id,name,size,mimeType`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': mimeType,
        'X-Upload-Content-Length': String(file.size),
      },
      body: JSON.stringify({
        name: cleanName,
        parents: [folderId],
        description: params.description || 'تطبيق القارئ فريد حسين',
      }),
    });

  let folderId = await ensureDriveFolderByName(targetFolder);
  if (signal?.aborted) {
    throw new Error('تم إلغاء رفع الملف.');
  }

  const uploadNotifId = `drive-${kind}-${Date.now().toString(36)}`;
  const uploadNotifLabel =
    kind === 'audio' ? `تلاوة ${cleanName}` : kind === 'video' ? `مقطع ${cleanName}` : cleanName;

  onProgress?.({ percent: 1, uploadedBytes: 0, totalBytes: file.size });
  notifyUploadProgress(uploadNotifId, uploadNotifLabel, 1, 'start');

  // 1. Initiate Google Drive v3 resumable upload session (auto-recover once if folder was deleted/foreign)
  let initRes = await openResumableSession(folderId);
  if (initRes.status === 404) {
    invalidateDriveFolderCache(targetFolder);
    folderId = await ensureDriveFolderByName(targetFolder);
    initRes = await openResumableSession(folderId);
  }
  if (!initRes.ok) {
    const txt = await initRes.text().catch(() => '');
    const msg = describeDriveApiError(initRes.status, txt, 'تعذّر بدء الرفع السحابي');
    notifyUploadProgress(uploadNotifId, uploadNotifLabel, 0, 'error', msg);
    throw new Error(msg);
  }

  const uploadUrl = initRes.headers.get('Location');
  if (!uploadUrl) {
    const msg = 'تعذّر الحصول على رابط جلسة الرفع السحابي. تأكد من صلاحية الاتصال.';
    notifyUploadProgress(uploadNotifId, uploadNotifLabel, 0, 'error', msg);
    throw new Error(msg);
  }

  // 2. Upload file bytes in 8 MB resumable chunks via XMLHttpRequest with HTTP 308 resume & retries
  const sendChunk = (
    chunkBlob: Blob,
    start: number,
    endExclusive: number,
    totalSize: number
  ): Promise<{
    done: boolean;
    nextOffset: number;
    meta?: { id?: string; name?: string; size?: string };
    retryable?: boolean;
    error?: Error;
  }> =>
    new Promise((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', uploadUrl, true);
      xhr.setRequestHeader('Content-Type', mimeType);
      xhr.setRequestHeader('Content-Range', `bytes ${start}-${endExclusive - 1}/${totalSize}`);

      const onAbort = () => xhr.abort();
      const cleanup = () => {
        if (signal) signal.removeEventListener('abort', onAbort);
      };

      if (signal) {
        if (signal.aborted) {
          resolve({ done: false, nextOffset: start, error: new Error('تم إلغاء رفع الملف.') });
          return;
        }
        signal.addEventListener('abort', onAbort, { once: true });
      }

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && totalSize > 0) {
          const uploaded = Math.min(totalSize, start + evt.loaded);
          const pct = Math.min(96, Math.max(1, Math.round((uploaded / totalSize) * 96)));
          onProgress?.({
            percent: pct,
            uploadedBytes: uploaded,
            totalBytes: totalSize,
          });
          notifyUploadProgress(uploadNotifId, uploadNotifLabel, pct, 'progress');
        }
      };

      xhr.onerror = () => {
        cleanup();
        resolve({
          done: false,
          nextOffset: start,
          retryable: true,
          error: new Error('تعذّر الاتصال بالتخزين السحابي أثناء رفع الملف. تحقق من الإنترنت ثم حاول مجددًا.'),
        });
      };
      xhr.onabort = () => {
        cleanup();
        resolve({
          done: false,
          nextOffset: start,
          error: new Error('تم إلغاء رفع الملف إلى التخزين السحابي.'),
        });
      };
      xhr.onload = () => {
        cleanup();
        if (xhr.status === 401) {
          clearInMemoryDriveSession({ forgetAccount: false });
          resolve({ done: false, nextOffset: start, error: createAuthExpiredError() });
          return;
        }
        if (xhr.status === 308) {
          const rangeOffset = parseDriveRangeHeaderOffset(xhr.getResponseHeader('Range'));
          resolve({
            done: false,
            nextOffset: rangeOffset !== null ? rangeOffset : endExclusive,
          });
          return;
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const meta = JSON.parse(xhr.responseText || '{}') as {
              id?: string;
              name?: string;
              size?: string;
            };
            resolve({ done: true, nextOffset: totalSize, meta });
          } catch {
            resolve({
              done: false,
              nextOffset: start,
              error: new Error('تم الرفع لكن تعذّر قراءة رد التخزين السحابي.'),
            });
          }
          return;
        }
        if (xhr.status >= 500 || xhr.status === 429) {
          resolve({
            done: false,
            nextOffset: start,
            retryable: true,
            error: new Error(
              describeDriveApiError(xhr.status, xhr.responseText || '', 'فشل رفع الملف إلى التخزين السحابي')
            ),
          });
          return;
        }
        resolve({
          done: false,
          nextOffset: start,
          error: new Error(
            describeDriveApiError(xhr.status, xhr.responseText || '', 'فشل رفع الملف إلى التخزين السحابي')
          ),
        });
      };

      xhr.send(chunkBlob);
    });

  let uploadedMeta: { id?: string; name?: string; size?: string } = {};
  let offset = 0;
  let retries = 0;
  const totalSize = file.size;

  while (offset < totalSize) {
    if (signal?.aborted) {
      throw new Error('تم إلغاء رفع الملف.');
    }
    const endExclusive = Math.min(totalSize, offset + DRIVE_RESUMABLE_CHUNK_BYTES);
    const chunkBlob = file.slice(offset, endExclusive);
    const chunkResult = await sendChunk(chunkBlob, offset, endExclusive, totalSize);

    if (chunkResult.done) {
      uploadedMeta = chunkResult.meta || {};
      break;
    }
    if (chunkResult.error) {
      if (chunkResult.retryable && retries < MAX_CHUNK_RETRIES && !signal?.aborted) {
        retries += 1;
        await new Promise((r) => setTimeout(r, retries * 1200));
        continue;
      }
      notifyUploadProgress(uploadNotifId, uploadNotifLabel, 0, 'error', chunkResult.error.message);
      throw chunkResult.error;
    }
    retries = 0;
    offset = chunkResult.nextOffset > offset ? chunkResult.nextOffset : endExclusive;
    const pct = Math.min(96, Math.max(1, Math.round((offset / totalSize) * 96)));
    onProgress?.({ percent: pct, uploadedBytes: offset, totalBytes: totalSize });
  }

  const fileId = uploadedMeta.id?.trim();
  if (!fileId) {
    throw new Error('لم يصل معرّف الملف من التخزين السحابي بعد الرفع.');
  }

  // 3. Grant public read-only link permission so listeners/viewers access directly without logging in
  try {
    await makeDriveFilePublicReadable(fileId);
  } catch (permErr) {
    await deleteGoogleDriveFile(fileId).catch((cleanupErr) => {
      console.warn('[googleDriveStore] rollback delete failed for file:', fileId, cleanupErr);
    });
    notifyUploadProgress(
      uploadNotifId,
      uploadNotifLabel,
      0,
      'error',
      permErr instanceof Error ? permErr.message : undefined
    );
    throw permErr;
  }

  try {
    if (signal?.aborted) {
      throw new Error('تم إلغاء رفع الملف.');
    }
  } catch (abortErr) {
    notifyUploadProgress(uploadNotifId, uploadNotifLabel, 0, 'error', (abortErr as Error).message);
    throw abortErr;
  }

  onProgress?.({ percent: 100, uploadedBytes: file.size, totalBytes: file.size });
  notifyUploadProgress(uploadNotifId, uploadNotifLabel, 100, 'done');

  const streamUrl = buildGoogleDriveStreamUrl(fileId);
  return {
    fileId,
    fileName: uploadedMeta.name || cleanName,
    url: kind === 'image' ? buildGoogleDriveImageUrl(fileId) : streamUrl,
    audioUrl: streamUrl,
    ...(kind === 'image' ? { thumbnailUrl: buildGoogleDriveImageUrl(fileId) } : {}),
    storagePath: makeGoogleDriveStoragePath(fileId),
    totalBytes: file.size,
    mimeType,
  };
}

/**
 * Fast resumable upload to the user's Google Drive with real-time byte-level % progress.
 * Sets public read-only permission so all listeners can stream without signing in.
 */
export async function uploadRecitationAudioToDrive(params: {
  file: File | Blob;
  surahNumber: number;
  filename?: string;
  onProgress?: (progress: GoogleDriveUploadProgress) => void;
  signal?: AbortSignal;
}): Promise<GoogleDriveUploadResult> {
  const { file, surahNumber, onProgress, signal } = params;
  const rawName = params.filename || (file instanceof File ? file.name : 'recitation.mp3');
  const cleanName = sanitizeDriveAudioFilename(surahNumber, rawName);
  const res = await uploadMediaFileToDrive({
    file,
    kind: 'audio',
    folderName: GOOGLE_DRIVE_FOLDER_NAME,
    filename: cleanName,
    description: `تلاوة القارئ فريد حسين — سورة ${surahNumber}`,
    onProgress,
    signal,
  });
  return {
    fileId: res.fileId,
    fileName: res.fileName,
    audioUrl: res.audioUrl,
    storagePath: res.storagePath,
    totalBytes: res.totalBytes,
    mimeType: res.mimeType,
  };
}

/**
 * Permanently deletes a file from the user's Google Drive.
 */
export async function deleteGoogleDriveFile(fileId: string): Promise<void> {
  const cleanId = extractGoogleDriveFileId(fileId) || fileId.trim();
  if (!/^[a-zA-Z0-9_-]{10,120}$/.test(cleanId)) {
    throw new Error('معرّف الملف السحابي غير صالح.');
  }
  const res = await driveFetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(cleanId)}`, {
    method: 'DELETE',
  });
  if (res.status === 404) {
    // Already removed on Drive
    return;
  }
  if (!res.ok) {
    throw new Error(`تعذّر حذف الملف من التخزين السحابي (${res.status}).`);
  }
}
