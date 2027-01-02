import type {
  ErrorReportRecord,
  ErrorReportSeverity,
  ErrorReportSource,
  ErrorReportStatus,
  UserRole,
} from '../types';
import {
  collection,
  db,
  deleteDoc,
  doc,
  ensureAnonymousAuth,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from './firebase';
import { getPlatformKind } from '../platform';
import { APP_VERSION_NAME } from './appUpdateChecker';

const LOCAL_ERROR_LOG_KEY = 'fareed_error_reports_v1';
const MAX_LOCAL_REPORTS = 30;
const MAX_CLOUD_REPORTS_PER_SESSION = 8;
const FINGERPRINT_COOLDOWN_MS = 60_000;

const sessionReportedAt = new Map<string, number>();
const pendingCloudWrites = new Map<string, { report: ErrorReportRecord; payload: Record<string, unknown>; bypassRateLimit?: boolean }>();
let sessionCloudCount = 0;
let handlersInstalled = false;
let isFlushingPendingQueue = false;
let activeCloudWrites = 0;

function isBenignOfflineError(err: unknown): boolean {
  const code = (err as { code?: string } | null)?.code;
  if (code === 'unavailable' || code === 'failed-precondition') return true;
  const msg = err instanceof Error ? err.message : String(err || '');
  return /offline|network error|failed to fetch/i.test(msg);
}

function enqueuePendingCloudWrite(
  report: ErrorReportRecord,
  payload: Record<string, unknown>,
  bypassRateLimit?: boolean
): void {
  if (pendingCloudWrites.size >= MAX_LOCAL_REPORTS) {
    const oldestKey = pendingCloudWrites.keys().next().value;
    if (oldestKey) pendingCloudWrites.delete(oldestKey);
  }
  pendingCloudWrites.set(report.id, { report, payload, bypassRateLimit });
}

async function flushPendingCloudReports(): Promise<void> {
  if (isFlushingPendingQueue || pendingCloudWrites.size === 0) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  isFlushingPendingQueue = true;
  try {
    const entries = Array.from(pendingCloudWrites.entries());
    for (const [id, entry] of entries) {
      if (!entry.bypassRateLimit && sessionCloudCount >= MAX_CLOUD_REPORTS_PER_SESSION) {
        break;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        break;
      }
      try {
        const uid = await ensureAnonymousAuth();
        if (!uid) break;
        const batch = writeBatch(db);
        batch.set(doc(db, 'errorReports', id), entry.payload);
        batch.set(doc(db, 'errorReportRate', uid), { lastReportAt: serverTimestamp() });
        await batch.commit();
        sessionCloudCount += 1;
        pendingCloudWrites.delete(id);
      } catch (err) {
        if (!isBenignOfflineError(err)) {
          console.warn('[errorReporter] Failed to retry cloud report:', id, err instanceof Error ? err.message : String(err));
        }
        break;
      }
    }
  } finally {
    isFlushingPendingQueue = false;
  }
}

const IGNORED_ERROR_PATTERNS = [
  /ResizeObserver loop/i,
  /AbortError/i,
  /The operation was aborted/i,
  /NotAllowedError/i,
  /play\(\) request was interrupted/i,
  /Script error\.?$/i,
  /chrome-extension:\/\//i,
  /moz-extension:\/\//i,
  /safari-extension:\/\//i,
  /Non-Error promise rejection captured/i,
];

export function shouldIgnoreRuntimeError(rawMessage: string): boolean {
  const msg = String(rawMessage || '').trim();
  if (!msg || msg.length < 3) return true;
  return IGNORED_ERROR_PATTERNS.some((re) => re.test(msg));
}

export function sanitizeErrorText(raw: unknown, maxLen = 480): string {
  let text = '';
  if (raw instanceof Error) {
    text = raw.message || raw.name || 'خطأ غير معروف';
  } else if (typeof raw === 'string') {
    text = raw;
  } else {
    try {
      text = JSON.stringify(raw);
    } catch {
      text = String(raw || 'خطأ غير معروف');
    }
  }

  const redacted = text
    // Redact emails
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[بريد محجوب]')
    // Redact Bearer / auth tokens & JWTs
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [محجوب]')
    .replace(/\beyJ[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{12,}\.[A-Za-z0-9_-]{6,}\b/g, '[رمز محجوب]')
    // Redact sensitive URL query params and bare key=value secrets
    .replace(/(\b(?:token|key|access_token|id_token|apiKey|password|secret|auth)=)[^&\s)'"]+/gi, '$1[محجوب]')
    // Redact API key literals
    .replace(/\bAIza[0-9A-Za-z\-_]{20,}\b/g, '[مفتاح محجوب]')
    // Neutralize external-service brand names for clean UI copy
    .replace(/Google\s*Drive/gi, 'التخزين السحابي')
    .replace(/Firebase\s*Console/gi, 'لوحة الإدارة السحابية')
    .replace(/Cloud\s*Firestore|Firestore|Firebase/gi, 'الخدمة السحابية')
    .replace(/Supabase|Cloudinary|Sentry|Crashlytics/gi, 'الخدمة الخارجية')
    .replace(/GitHub/gi, 'مستودع التحديثات')
    // Strip control chars and normalize whitespace
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!redacted) return 'حدث خطأ غير متوقع أثناء التشغيل.';
  return redacted.length > maxLen ? `${redacted.slice(0, maxLen - 1)}…` : redacted;
}

export function sanitizeStackSnippet(rawStack: unknown, maxLen = 1200): string {
  if (typeof rawStack !== 'string' || !rawStack.trim()) return '';
  const cleaned = rawStack
    .replace(/https?:\/\/[^\s/]+/g, '')
    .replace(/\/home\/[^\s/:]+/g, '')
    .replace(/file:\/\/\/[^\s:)]+/g, '')
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[بريد محجوب]')
    .replace(/(\b(?:token|key|access_token|id_token|apiKey|password|secret|auth)=)[^&\s)'"]+/gi, '$1[محجوب]')
    .replace(/Google\s*Drive/gi, 'cloud-storage')
    .replace(/Firebase|Firestore/gi, 'cloud-db')
    .trim();
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1)}…` : cleaned;
}

export function buildErrorFingerprint(source: ErrorReportSource, message: string, route: string): string {
  const normalized = `${source}|${route.split('?')[0].slice(0, 60)}|${message.slice(0, 120).replace(/\d+/g, '#')}`;
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `err_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

export function classifyErrorSeverity(
  source: ErrorReportSource,
  message: string
): ErrorReportSeverity {
  if (source === 'react_boundary') return 'critical';
  if (/ChunkLoadError|Loading chunk|out of memory|quota|permission|network error|failed to fetch/i.test(message)) {
    return source === 'window_error' ? 'critical' : 'high';
  }
  if (source === 'window_error' || source === 'unhandled_rejection' || source === 'storage_sync') {
    return 'high';
  }
  if (source === 'manual') return 'medium';
  return 'medium';
}

export function getSafeCurrentRoute(): string {
  if (typeof window === 'undefined') return '/';
  const raw = `${window.location.pathname || '/'}`;
  return raw.slice(0, 180) || '/';
}

function generateReportId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `er_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

export function getLocalErrorReports(): ErrorReportRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_ERROR_LOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ErrorReportRecord[]) : [];
  } catch (err) {
    console.warn('[errorReporter] Failed to read local error log:', err instanceof Error ? err.message : String(err));
    return [];
  }
}

function saveLocalErrorReport(report: ErrorReportRecord): void {
  try {
    const existing = getLocalErrorReports();
    const next = [report, ...existing.filter((r) => r.id !== report.id)].slice(0, MAX_LOCAL_REPORTS);
    localStorage.setItem(LOCAL_ERROR_LOG_KEY, JSON.stringify(next));
  } catch (err) {
    console.warn('[errorReporter] Failed to persist local error report:', err instanceof Error ? err.message : String(err));
  }
}

export function formatErrorReportForCopy(report: ErrorReportRecord): string {
  const lines = [
    `تنبيه عطل — الإصدار ${report.appVersion}`,
    `الحالة: ${report.status === 'resolved' ? 'تم إصلاحه' : 'مفتوح'}`,
    `الأهمية: ${report.severity === 'critical' ? 'حرج' : report.severity === 'high' ? 'عالي' : 'متوسط'}`,
    `المصدر: ${report.source}`,
    `الدور: ${report.userRole}`,
    `المنصة: ${report.platform}`,
    `المسار: ${report.route}`,
    `التاريخ: ${new Date(report.createdAt).toLocaleString('ar-EG')}`,
    `الرسالة: ${report.message}`,
  ];
  if (report.stackSnippet) {
    lines.push(`التفاصيل:\n${report.stackSnippet}`);
  }
  return lines.join('\n');
}

export function resetErrorReporterSessionStateForTest(): void {
  sessionReportedAt.clear();
  pendingCloudWrites.clear();
  sessionCloudCount = 0;
  isFlushingPendingQueue = false;
  activeCloudWrites = 0;
}

export async function reportAppError(params: {
  source: ErrorReportSource;
  error: unknown;
  severity?: ErrorReportSeverity;
  route?: string;
  userRole?: 'guest' | UserRole;
  stack?: string;
  skipIgnoreCheck?: boolean;
  bypassRateLimit?: boolean;
}): Promise<ErrorReportRecord | null> {
  if (typeof window === 'undefined') return null;

  const rawMessage =
    params.error instanceof Error
      ? `${params.error.name ? `${params.error.name}: ` : ''}${params.error.message}`
      : typeof params.error === 'string'
        ? params.error
        : '';

  if (!params.skipIgnoreCheck && shouldIgnoreRuntimeError(rawMessage)) {
    return null;
  }

  const message = sanitizeErrorText(params.error, 480);
  const route = (params.route || getSafeCurrentRoute()).slice(0, 180) || '/';
  const fingerprint = buildErrorFingerprint(params.source, message, route);
  const now = Date.now();

  if (!params.bypassRateLimit) {
    const lastSent = sessionReportedAt.get(fingerprint) || 0;
    if (now - lastSent < FINGERPRINT_COOLDOWN_MS) {
      return null;
    }
  }
  sessionReportedAt.set(fingerprint, now);

  const stackSnippet = sanitizeStackSnippet(
    params.stack || (params.error instanceof Error ? params.error.stack : ''),
    1200
  );

  const severity = params.severity || classifyErrorSeverity(params.source, message);
  const platform = String(getPlatformKind()).slice(0, 40);
  const appVersion = String(APP_VERSION_NAME || '2.0.0').slice(0, 40);
  const userRole: 'guest' | UserRole = params.userRole || 'guest';

  const report: ErrorReportRecord = {
    id: generateReportId(),
    fingerprint,
    severity,
    source: params.source,
    status: 'open',
    message,
    ...(stackSnippet ? { stackSnippet } : {}),
    route,
    platform,
    appVersion,
    userRole,
    createdAt: now,
  };

  saveLocalErrorReport(report);

  // Prevent infinite recursion if errorReports collection itself triggers the error
  if (/errorReports/i.test(message) || /errorReports/i.test(stackSnippet)) {
    return report;
  }

  // Respect session cloud cap for automatic reports
  if (
    !params.bypassRateLimit &&
    sessionCloudCount + activeCloudWrites >= MAX_CLOUD_REPORTS_PER_SESSION
  ) {
    return report;
  }

  const payload: Record<string, unknown> = {
    fingerprint: report.fingerprint,
    severity: report.severity,
    source: report.source,
    status: 'open',
    message: report.message,
    route: report.route,
    platform: report.platform,
    appVersion: report.appVersion,
    userRole: report.userRole,
    createdAt: report.createdAt,
  };
  if (report.stackSnippet) {
    payload.stackSnippet = report.stackSnippet;
  }

  // If offline, enqueue for retry as soon as connectivity returns
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    enqueuePendingCloudWrite(report, payload, params.bypassRateLimit);
    return report;
  }

  activeCloudWrites += 1;
  try {
    const uid = await ensureAnonymousAuth();
    if (!uid) {
      enqueuePendingCloudWrite(report, payload, params.bypassRateLimit);
      return report;
    }
    const batch = writeBatch(db);
    batch.set(doc(db, 'errorReports', report.id), payload);
    batch.set(doc(db, 'errorReportRate', uid), { lastReportAt: serverTimestamp() });
    await batch.commit();
    sessionCloudCount += 1;
    pendingCloudWrites.delete(report.id);
  } catch (err) {
    enqueuePendingCloudWrite(report, payload, params.bypassRateLimit);
    if (!isBenignOfflineError(err)) {
      console.warn('[errorReporter] Cloud report upload failed; queued for retry:', err instanceof Error ? err.message : String(err));
    }
  } finally {
    activeCloudWrites = Math.max(0, activeCloudWrites - 1);
  }

  return report;
}

export function subscribeToOwnerErrorReports(
  onData: (reports: ErrorReportRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const q = query(
    collection(db, 'errorReports'),
    orderBy('createdAt', 'desc'),
    limit(40)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: ErrorReportRecord[] = snapshot.docs.map((d) => {
        const data = d.data() as Omit<ErrorReportRecord, 'id'>;
        return {
          ...data,
          id: d.id,
        };
      });
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function updateErrorReportStatus(
  reportId: string,
  status: ErrorReportStatus,
  actorUid: string
): Promise<void> {
  await updateDoc(doc(db, 'errorReports', reportId), {
    status,
    resolvedAt: status === 'resolved' ? Date.now() : null,
    resolvedBy: status === 'resolved' ? actorUid : null,
  });
}

export async function deleteErrorReport(reportId: string): Promise<void> {
  await deleteDoc(doc(db, 'errorReports', reportId));
}

export function installGlobalErrorHandlers(getRole: () => 'guest' | UserRole): void {
  if (typeof window === 'undefined' || handlersInstalled) return;
  handlersInstalled = true;

  window.addEventListener('online', () => {
    void flushPendingCloudReports();
  });

  window.addEventListener('error', (event) => {
    // Ignore pure resource 404 errors on optional images/fonts
    if (event.target && event.target !== window) {
      return;
    }
    const err = event.error || new Error(event.message || 'خطأ غير معالج في الواجهة');
    void reportAppError({
      source: 'window_error',
      error: err,
      stack: err instanceof Error ? err.stack : `${event.filename || ''}:${event.lineno || 0}:${event.colno || 0}`,
      userRole: getRole(),
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const msg = reason instanceof Error ? reason.message : String(reason || '');
    if (shouldIgnoreRuntimeError(msg)) return;
    void reportAppError({
      source: 'unhandled_rejection',
      error: reason,
      userRole: getRole(),
    });
  });
}
