import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import {
  getPrayerTimes,
  getResolvedCityFromPrefs,
  loadStoredPrayerPrefs,
  type PrayerNameKey,
} from './prayerTimes';
import {
  LOCAL_AZKAR_AUDIO,
  DEFAULT_ADHAN_VOICES,
  getSelectedAdhanVoiceId,
  resolveAdhanVoiceForPrayer,
  resolveLocalAdhanResNameForPrayer,
} from '../data/adhanVoices';
import {
  cancelNativeAlarms,
  isAndroidNative,
  scheduleNativeAlarms,
  setNativeTransferActive,
  skipNativePrayerOccurrence,
  stopNativeAdhan,
  type NativeAlarmPayload,
} from './nativeAdhan';

const INBOX_STORAGE_KEY = 'fareed_notif_inbox_v3';
const SKIPPED_PRAYERS_STORAGE_KEY = 'fareed_skipped_prayers_v1';
const ANDROID_CHANNEL_ID = 'sakina_prayer_v1';
const PRE_ADHAN_CHANNEL_ID = 'sakina_pre_adhan_v1';
export const ADHAN_ACTION_TYPE_ID = 'ADHAN_ALERT';
export const PRE_ADHAN_ACTION_TYPE_ID = 'PRE_ADHAN_ALERT';
export const PRE_ADHAN_LEAD_MS = 10 * 60_000;

/** Matches native AdhanAlarmReceiver.buildOccurrenceKey (`YYYY-M-D_prayerKey`). */
export function buildSkipPrayerKey(dateOrMs: Date | number, prayerKey: string): string {
  if (!prayerKey) return '';
  const d = dateOrMs instanceof Date ? dateOrMs : new Date(dateOrMs);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}_${prayerKey}`;
}

export function isPrayerSkipped(skipKey: string): boolean {
  if (!skipKey || typeof localStorage === 'undefined') return false;
  try {
    const raw = localStorage.getItem(SKIPPED_PRAYERS_STORAGE_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw) as unknown;
    return Array.isArray(list) && list.includes(skipKey);
  } catch {
    return false;
  }
}

export function markPrayerSkipped(skipKey: string): void {
  if (!skipKey) return;
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(SKIPPED_PRAYERS_STORAGE_KEY);
      const existing = raw ? (JSON.parse(raw) as unknown) : [];
      const list = Array.isArray(existing) ? existing.filter((k) => typeof k === 'string') : [];
      if (!list.includes(skipKey)) {
        list.push(skipKey);
      }
      localStorage.setItem(SKIPPED_PRAYERS_STORAGE_KEY, JSON.stringify(list.slice(-40)));
    } catch {
      // ignore storage quota errors
    }
  }
  void skipNativePrayerOccurrence(skipKey);
}

export interface NotificationInboxItem {
  id: string;
  title: string;
  body: string;
  createdAt: number;
  read: boolean;
}

export interface NotificationPlanSummary {
  granted: boolean;
  scheduledCount: number;
  daysCovered: number;
  mode: 'native-local' | 'web-notification' | 'unavailable';
  exactAlarmHint?: string;
  message: string;
}

export interface AdhanNotificationCallbacks {
  onPlayPrayer?: (prayerLabel: string, prayerKey?: string) => void;
  onStopAdhan?: () => void;
  onSnoozeAdhan?: (prayerLabel: string, minutes: number, prayerKey?: string) => void;
  onSkipPrayer?: (prayerLabel: string, prayerKey?: string, skipKey?: string) => void;
  onRemindPreAdhan10m?: (prayerLabel: string, prayerKey?: string, skipKey?: string) => void;
  onOpenPrayer?: () => void;
}

let actionsRegistered = false;
let webSnoozeTimerId: number | null = null;

export const NOTIFICATION_INBOX_UPDATED_EVENT = 'fareed:notification-inbox-updated';

function emitInboxUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(NOTIFICATION_INBOX_UPDATED_EVENT));
  }
}

export function loadNotificationInbox(): NotificationInboxItem[] {
  try {
    const raw = localStorage.getItem(INBOX_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as NotificationInboxItem[]) : [];
  } catch {
    return [];
  }
}

function saveNotificationInbox(items: NotificationInboxItem[]): NotificationInboxItem[] {
  try {
    localStorage.setItem(INBOX_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
  emitInboxUpdated();
  return items;
}

export function pushInboxNotification(title: string, body: string): NotificationInboxItem[] {
  const current = loadNotificationInbox();
  const item: NotificationInboxItem = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    body,
    createdAt: Date.now(),
    read: false,
  };
  return saveNotificationInbox([item, ...current].slice(0, 30));
}

export function markInboxAllRead(): NotificationInboxItem[] {
  return saveNotificationInbox(loadNotificationInbox().map((i) => ({ ...i, read: true })));
}

export function markInboxItemRead(id: string): NotificationInboxItem[] {
  return saveNotificationInbox(
    loadNotificationInbox().map((i) => (i.id === id ? { ...i, read: true } : i))
  );
}

export function deleteInboxNotification(id: string): NotificationInboxItem[] {
  return saveNotificationInbox(loadNotificationInbox().filter((i) => i.id !== id));
}

export function clearNotificationInbox(): NotificationInboxItem[] {
  return saveNotificationInbox([]);
}

export function formatRelativeNotificationTime(epochMs: number): string {
  if (!epochMs || !Number.isFinite(epochMs)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - epochMs) / 1000));
  if (diffSec < 60) return 'الآن';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `منذ ${diffMin} د`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `منذ ${diffHr} س`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'أمس';
  if (diffDay < 7) return `منذ ${diffDay} أيام`;
  try {
    return new Date(epochMs).toLocaleDateString('ar-EG', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

export const PRAYER_LABELS: Record<Exclude<PrayerNameKey, 'sunrise'>, string> = {
  fajr: 'أذان الفجر',
  dhuhr: 'أذان الظهر',
  asr: 'أذان العصر',
  maghrib: 'أذان المغرب',
  isha: 'أذان العشاء',
};

export type NotificationPermissionState = 'granted' | 'denied' | 'prompt' | 'unsupported';

export async function getNotificationPermissionState(): Promise<NotificationPermissionState> {
  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display === 'granted') return 'granted';
      if (perm.display === 'denied') return 'denied';
      return 'prompt';
    } catch {
      return 'unsupported';
    }
  }
  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    return 'prompt';
  }
  return 'unsupported';
}

export async function registerAdhanNotificationActions(): Promise<void> {
  if (!Capacitor.isNativePlatform() || actionsRegistered) return;
  try {
    await LocalNotifications.registerActionTypes({
      types: [
        {
          id: ADHAN_ACTION_TYPE_ID,
          actions: [
            {
              id: 'stop_adhan',
              title: 'إيقاف الأذان',
              destructive: true,
            },
            {
              id: 'snooze_5m',
              title: 'تأجيل ٥ دقائق',
            },
            {
              id: 'open_prayer',
              title: 'فتح المواقيت',
              foreground: true,
            },
          ],
        },
        {
          id: PRE_ADHAN_ACTION_TYPE_ID,
          actions: [
            {
              id: 'skip_prayer',
              title: 'تخطي أذان هذه الصلاة',
              destructive: true,
            },
            {
              id: 'remind_10m',
              title: 'تذكير بعد ١٠ دقائق',
            },
          ],
        },
      ],
    });
    actionsRegistered = true;
  } catch {
    // Non-blocking on platforms that do not support action types
  }
}

export function attachAdhanNotificationActionListener(
  callbacks: AdhanNotificationCallbacks
): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  void registerAdhanNotificationActions();

  let actionHandle: { remove: () => Promise<void> } | null = null;
  let recvHandle: { remove: () => Promise<void> } | null = null;
  let disposed = false;

  LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
    const extra = (event.notification?.extra || {}) as {
      type?: string;
      prayerKey?: string;
      label?: string;
      skipKey?: string;
    };
    const label = extra.label || event.notification?.title || 'حان وقت الأذان';
    if (event.actionId === 'skip_prayer') {
      const skipKey = extra.skipKey || (extra.prayerKey ? buildSkipPrayerKey(Date.now(), extra.prayerKey) : '');
      if (skipKey) markPrayerSkipped(skipKey);
      callbacks.onSkipPrayer?.(label, extra.prayerKey, skipKey);
      return;
    }
    if (event.actionId === 'remind_10m') {
      const skipKey = extra.skipKey || (extra.prayerKey ? buildSkipPrayerKey(Date.now(), extra.prayerKey) : '');
      if (callbacks.onRemindPreAdhan10m) {
        callbacks.onRemindPreAdhan10m(label, extra.prayerKey, skipKey);
      } else {
        void schedulePreAdhanReminder10m(label, extra.prayerKey || 'dhuhr', skipKey);
      }
      return;
    }
    if (event.actionId === 'stop_adhan') {
      void stopNativeAdhan();
      callbacks.onStopAdhan?.();
      return;
    }
    if (event.actionId === 'snooze_5m') {
      void stopNativeAdhan();
      callbacks.onSnoozeAdhan?.(label, 5, extra.prayerKey);
      return;
    }
    if (event.actionId === 'open_prayer') {
      callbacks.onOpenPrayer?.();
      return;
    }
    if (extra.type === 'pre_adhan') {
      callbacks.onOpenPrayer?.();
      return;
    }
    if (extra.type === 'adhan') {
      callbacks.onPlayPrayer?.(label, extra.prayerKey);
      callbacks.onOpenPrayer?.();
    }
  })
    .then((handle) => {
      if (disposed) void handle.remove();
      else actionHandle = handle;
    })
    .catch((err) => {
      console.warn('[notificationPlanner] action listener registration failed:', err);
    });

  LocalNotifications.addListener('localNotificationReceived', (notif) => {
    const extra = (notif.extra || {}) as {
      type?: string;
      prayerKey?: string;
      label?: string;
      skipKey?: string;
    };
    if (extra.type === 'adhan') {
      if (extra.skipKey && isPrayerSkipped(extra.skipKey)) return;
      callbacks.onPlayPrayer?.(extra.label || notif.title || 'حان وقت الأذان', extra.prayerKey);
    }
  })
    .then((handle) => {
      if (disposed) void handle.remove();
      else recvHandle = handle;
    })
    .catch((err) => {
      console.warn('[notificationPlanner] received listener registration failed:', err);
    });

  return () => {
    disposed = true;
    if (actionHandle) void actionHandle.remove();
    if (recvHandle) void recvHandle.remove();
  };
}

export function clearPendingWebSnooze(): void {
  if (webSnoozeTimerId !== null) {
    window.clearTimeout(webSnoozeTimerId);
    webSnoozeTimerId = null;
  }
}

export async function scheduleSnoozedAdhanNotification(
  prayerLabel: string,
  minutes = 5,
  onWebFire?: () => void
): Promise<{ ok: boolean; message: string }> {
  const safeMinutes = Math.max(1, Math.min(60, Math.round(minutes)));
  const fireAtMs = Date.now() + safeMinutes * 60_000;
  const fireAt = new Date(fireAtMs);
  const prayerKey: Exclude<PrayerNameKey, 'sunrise'> = prayerLabel.includes('الفجر')
    ? 'fajr'
    : prayerLabel.includes('العصر')
      ? 'asr'
      : prayerLabel.includes('المغرب')
        ? 'maghrib'
        : prayerLabel.includes('العشاء')
          ? 'isha'
          : 'dhuhr';
  const prefs = loadStoredPrayerPrefs();
  const active = resolveAdhanVoiceForPrayer(
    DEFAULT_ADHAN_VOICES,
    getSelectedAdhanVoiceId(),
    prayerKey,
    prefs.prayerVoiceIds
  );
  const resName = resolveLocalAdhanResNameForPrayer(active, prayerKey);

  if (isAndroidNative()) {
    const res = await scheduleNativeAlarms([
      {
        id: 9500 + Math.floor(Math.random() * 400),
        atMs: fireAtMs,
        title: `تذكير: ${prayerLabel}`,
        body: `تأجيل لمدة ${safeMinutes} دقائق · حيّ على الصلاة`,
        resName,
        route: '/prayer',
        kind: 'adhan',
        prayerKey,
      },
    ]);
    if (res.ok) {
      return {
        ok: true,
        message: `سيُعاد الأذان الكامل لـ ${prayerLabel} بعد ${safeMinutes} دقائق.`,
      };
    }
  }

  if (Capacitor.isNativePlatform()) {
    try {
      await registerAdhanNotificationActions();
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 9500 + Math.floor(Math.random() * 400),
            title: `تذكير: ${prayerLabel}`,
            body: `تأجيل لمدة ${safeMinutes} دقائق · حيّ على الصلاة`,
            channelId: ANDROID_CHANNEL_ID,
            sound: Capacitor.getPlatform() === 'ios' ? `${resName}_ios.caf` : undefined,
            actionTypeId: ADHAN_ACTION_TYPE_ID,
            extra: { type: 'adhan', prayerKey, label: prayerLabel },
            schedule: { at: fireAt, allowWhileIdle: true },
          },
        ],
      });
      return {
        ok: true,
        message: `سيُعاد تنبيه ${prayerLabel} بعد ${safeMinutes} دقائق.`,
      };
    } catch {
      return { ok: false, message: 'تعذّر جدولة التأجيل على الجهاز.' };
    }
  }

  clearPendingWebSnooze();
  webSnoozeTimerId = window.setTimeout(() => {
    webSnoozeTimerId = null;
    onWebFire?.();
  }, safeMinutes * 60_000);
  return {
    ok: true,
    message: `تم تأجيل تنبيه ${prayerLabel} لمدة ${safeMinutes} دقائق.`,
  };
}

let webPreAdhanTimerId: number | null = null;

export async function schedulePreAdhanReminder10m(
  prayerLabel: string,
  prayerKey: string,
  skipKey: string,
  onWebFire?: () => void
): Promise<{ ok: boolean; message: string }> {
  const fireAtMs = Date.now() + PRE_ADHAN_LEAD_MS;
  const fireAt = new Date(fireAtMs);
  const title = `تذكير: ${prayerLabel}`;
  const body = 'هل ترغب في تخطي أذان هذه الصلاة أم إبقاؤه مفعّلًا؟';

  if (isAndroidNative()) {
    const res = await scheduleNativeAlarms([
      {
        id: 9100 + Math.floor(Math.random() * 350),
        atMs: fireAtMs,
        title,
        body,
        resName: '',
        route: '/prayer',
        kind: 'pre_adhan',
        prayerKey,
        skipKey,
      },
    ]);
    if (res.ok) {
      return { ok: true, message: `سيصلك تنبيه ${prayerLabel} مجددًا بعد ١٠ دقائق.` };
    }
  }

  if (Capacitor.isNativePlatform()) {
    try {
      await registerAdhanNotificationActions();
      await LocalNotifications.schedule({
        notifications: [
          {
            id: 9100 + Math.floor(Math.random() * 350),
            title,
            body,
            channelId: PRE_ADHAN_CHANNEL_ID,
            actionTypeId: PRE_ADHAN_ACTION_TYPE_ID,
            extra: { type: 'pre_adhan', prayerKey, label: prayerLabel, skipKey },
            schedule: { at: fireAt, allowWhileIdle: true },
          },
        ],
      });
      return { ok: true, message: `سيصلك تنبيه ${prayerLabel} مجددًا بعد ١٠ دقائق.` };
    } catch {
      return { ok: false, message: 'تعذّر جدولة إعادة التذكير.' };
    }
  }

  if (webPreAdhanTimerId !== null) {
    window.clearTimeout(webPreAdhanTimerId);
    webPreAdhanTimerId = null;
  }
  webPreAdhanTimerId = window.setTimeout(() => {
    webPreAdhanTimerId = null;
    onWebFire?.();
  }, PRE_ADHAN_LEAD_MS);
  return { ok: true, message: `سيصلك تنبيه ${prayerLabel} مجددًا بعد ١٠ دقائق.` };
}

export async function triggerWebAdhanNotification(
  title: string,
  body: string,
  options?: { onClick?: () => void }
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const iconUrl = `${import.meta.env.BASE_URL || '/'}app-icon-512.png`;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: iconUrl,
          badge: iconUrl,
          tag: 'fareed-adhan-alert',
          requireInteraction: true,
          renotify: true,
          dir: 'rtl',
          lang: 'ar',
          vibrate: [240, 120, 240, 120, 360],
          actions: [
            { action: 'stop_adhan', title: 'إيقاف الأذان' },
            { action: 'snooze_5m', title: 'تأجيل ٥ دقائق' },
          ],
          data: { type: 'adhan', label: title },
        } as NotificationOptions);
        return true;
      }
    }
  } catch {
    // Fallback to classic Notification API below
  }

  try {
    const notif = new Notification(title, {
      body,
      icon: iconUrl,
      badge: iconUrl,
      tag: 'fareed-adhan-alert',
      requireInteraction: true,
      dir: 'rtl',
      lang: 'ar',
    } as NotificationOptions);
    notif.onclick = () => {
      try {
        window.focus();
      } catch {
        // ignore
      }
      options?.onClick?.();
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}

export async function notifySystemEvent(
  title: string,
  body: string,
  options?: {
    tag?: string;
    silent?: boolean;
    addToInbox?: boolean;
    onClick?: () => void;
  }
): Promise<boolean> {
  if (options?.addToInbox !== false) {
    pushInboxNotification(title, body);
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const iconUrl = `${import.meta.env.BASE_URL || '/'}app-icon-512.png`;
  const tag = options?.tag || 'fareed-system-event';

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: iconUrl,
          badge: iconUrl,
          tag,
          silent: Boolean(options?.silent),
          renotify: !options?.silent,
          dir: 'rtl',
          lang: 'ar',
        } as NotificationOptions);
        return true;
      }
    }
  } catch {
    // Fallback to Notification constructor below
  }

  try {
    const notif = new Notification(title, {
      body,
      icon: iconUrl,
      badge: iconUrl,
      tag,
      silent: Boolean(options?.silent),
      dir: 'rtl',
      lang: 'ar',
    } as NotificationOptions);
    if (options?.onClick) {
      notif.onclick = () => {
        try {
          window.focus();
        } catch {
          // ignore
        }
        options.onClick?.();
        notif.close();
      };
    }
    return true;
  } catch {
    return false;
  }
}

const lastUploadNotifStep = new Map<string, number>();

export function notifyUploadProgress(
  uploadId: string,
  label: string,
  percent: number,
  stage: 'start' | 'progress' | 'done' | 'error',
  errorMessage?: string
): void {
  const safePct = Math.max(0, Math.min(100, Math.round(percent)));
  const tag = `fareed-upload-${uploadId}`;
  const transferKey = `upload:${uploadId}`;

  if (stage === 'start') {
    lastUploadNotifStep.set(uploadId, 0);
    setNativeTransferActive(transferKey, true, {
      title: `جاري رفع ${label}`,
      body: 'يمكنك متابعة التقدم من الإشعارات',
    });
    void notifySystemEvent(`جاري رفع ${label}`, 'بدأ الرفع — يمكنك متابعة التقدم من الإشعارات.', {
      tag,
      silent: true,
      addToInbox: false,
    });
    return;
  }

  if (stage === 'progress') {
    const bucket = Math.floor(safePct / 25) * 25;
    const prev = lastUploadNotifStep.get(uploadId) ?? -1;
    if (bucket <= prev || bucket <= 0 || bucket >= 100) return;
    lastUploadNotifStep.set(uploadId, bucket);
    setNativeTransferActive(transferKey, true, {
      title: `جاري رفع ${label}`,
      body: `اكتمل ${safePct}% من الرفع`,
    });
    void notifySystemEvent(`جاري رفع ${label}`, `اكتمل ${safePct}% من الرفع.`, {
      tag,
      silent: true,
      addToInbox: false,
    });
    return;
  }

  lastUploadNotifStep.delete(uploadId);
  setNativeTransferActive(transferKey, false);

  if (stage === 'done') {
    void notifySystemEvent(`تم رفع ${label} بنجاح`, 'أصبح الملف جاهزًا ومتاحًا داخل التطبيق.', {
      tag,
      silent: false,
      addToInbox: true,
    });
    return;
  }

  void notifySystemEvent(
    `تعذّر رفع ${label}`,
    errorMessage || 'حدث خطأ أثناء رفع الملف. يمكنك المحاولة مرة أخرى.',
    {
      tag,
      silent: false,
      addToInbox: true,
    }
  );
}

const lastDownloadNotifStep = new Map<string, number>();

export function notifyDownloadProgress(
  downloadId: string,
  label: string,
  percent: number,
  stage: 'start' | 'progress' | 'done' | 'error' | 'cancelled',
  errorMessage?: string
): void {
  const safePct = Math.max(0, Math.min(100, Math.round(percent)));
  const tag = `fareed-download-${downloadId}`;
  const transferKey = `download:${downloadId}`;

  if (stage === 'start') {
    lastDownloadNotifStep.set(downloadId, 0);
    setNativeTransferActive(transferKey, true, {
      title: `جاري تنزيل ${label}`,
      body: 'يمكنك متابعة التقدم من الإشعارات',
    });
    void notifySystemEvent(`جاري تنزيل ${label}`, 'بدأ التنزيل — يمكنك متابعة التقدم من الإشعارات.', {
      tag,
      silent: true,
      addToInbox: false,
    });
    return;
  }

  if (stage === 'progress') {
    const bucket = Math.floor(safePct / 25) * 25;
    const prev = lastDownloadNotifStep.get(downloadId) ?? -1;
    if (bucket <= prev || bucket <= 0 || bucket >= 100) return;
    lastDownloadNotifStep.set(downloadId, bucket);
    setNativeTransferActive(transferKey, true, {
      title: `جاري تنزيل ${label}`,
      body: `اكتمل ${safePct}% من التنزيل`,
    });
    void notifySystemEvent(`جاري تنزيل ${label}`, `اكتمل ${safePct}% من التنزيل.`, {
      tag,
      silent: true,
      addToInbox: false,
    });
    return;
  }

  lastDownloadNotifStep.delete(downloadId);
  setNativeTransferActive(transferKey, false);

  if (stage === 'cancelled') {
    return;
  }

  if (stage === 'done') {
    void notifySystemEvent(`تم تنزيل ${label} بنجاح`, 'أصبح الملف محفوظًا ومتاحًا بدون إنترنت.', {
      tag,
      silent: false,
      addToInbox: true,
    });
    return;
  }

  void notifySystemEvent(
    `تعذّر تنزيل ${label}`,
    errorMessage || 'حدث خطأ أثناء التنزيل. يمكنك المحاولة مرة أخرى.',
    {
      tag,
      silent: false,
      addToInbox: true,
    }
  );
}

/**
 * Deterministic 7-day notification planner.
 * - Android native: uses native AlarmManager.setAlarmClock + ForegroundService playing FULL bundled local MP3s
 *   (Adhan & spoken Arabic Azkar) even when the app is completely killed and the screen is locked!
 * - iOS native: schedules Capacitor LocalNotifications using bundled local spoken Azkar MP3s & 29s Adhan CAF alerts.
 * - Web browser: requests Notification API permission and plays local MP3s instantaneously while open.
 */
export async function planRollingNotifications(options: {
  enabledPrayers: Record<string, boolean>;
  azkarMorning: boolean;
  azkarEvening: boolean;
  days?: number;
  adhanResName?: string;
  silent?: boolean;
}): Promise<NotificationPlanSummary> {
  const days = Math.min(7, Math.max(1, options.days ?? 7));

  if (Capacitor.isNativePlatform()) {
    try {
      const perm = options.silent
        ? await LocalNotifications.checkPermissions()
        : await LocalNotifications.requestPermissions();
      if (perm.display !== 'granted') {
        return {
          granted: false,
          scheduledCount: 0,
          daysCovered: 0,
          mode: 'native-local',
          message: 'تم رفض إذن الإشعارات. يمكنك تفعيله من إعدادات التطبيق في نظام الجهاز.',
        };
      }

      const prefs = loadStoredPrayerPrefs();
      const city = getResolvedCityFromPrefs(prefs);
      const lat = prefs.customCoords ? prefs.customCoords.lat : city.latitude;
      const lng = prefs.customCoords ? prefs.customCoords.lng : city.longitude;
      const tz = prefs.customCoords ? prefs.customCoords.timeZone : city.timeZone;

      const selectedVoiceId = getSelectedAdhanVoiceId();
      const now = Date.now();
      const prayerKeys = Object.keys(PRAYER_LABELS) as Array<keyof typeof PRAYER_LABELS>;

      // Android native path: exact AlarmManager.setAlarmClock + ForegroundService FULL local audio (Adhan only; Azkar is text-only!)
      if (isAndroidNative()) {
        // Clear any legacy Capacitor notifications so we never double-fire
        const pending = await LocalNotifications.getPending().catch(() => ({ notifications: [] }));
        if (pending.notifications.length > 0) {
          await LocalNotifications.cancel({ notifications: pending.notifications }).catch((err) => {
            console.warn('[notificationPlanner] failed to cancel legacy pending notifications:', err);
          });
        }

        const alarms: NativeAlarmPayload[] = [];

        for (let dayOffset = 0; dayOffset < days; dayOffset++) {
          const targetDate = new Date(now + dayOffset * 86_400_000);
          const pt = getPrayerTimes(
            lat,
            lng,
            prefs.method || city.method,
            tz,
            prefs.madhab,
            prefs.offsets,
            'arabic',
            targetDate
          );

          prayerKeys.forEach((key, slotIdx) => {
            if (!options.enabledPrayers[key]) return;
            const ts = pt.timestamps[key];
            const skipKey = buildSkipPrayerKey(ts, key);
            if (ts > now + 5_000) {
              const voiceForPrayer = resolveAdhanVoiceForPrayer(
                DEFAULT_ADHAN_VOICES,
                selectedVoiceId,
                key,
                prefs.prayerVoiceIds
              );
              const resForPrayer =
                key === 'fajr' && options.adhanResName
                  ? options.adhanResName
                  : resolveLocalAdhanResNameForPrayer(voiceForPrayer, key);

              // 10-minute pre-Adhan alert with "Skip this prayer" & "Remind in 10m" actions
              const preTs = ts - PRE_ADHAN_LEAD_MS;
              if (preTs > now + 5_000) {
                alarms.push({
                  id: 3000 + dayOffset * 10 + slotIdx,
                  atMs: preTs,
                  title: `باقي ١٠ دقائق على ${PRAYER_LABELS[key]}`,
                  body: `${city.name} · يمكنك تخطي أذان هذه الصلاة أو إعادة التذكير`,
                  resName: '',
                  route: '/prayer',
                  kind: 'pre_adhan',
                  prayerKey: key,
                  skipKey,
                });
              }

              alarms.push({
                id: 2000 + dayOffset * 10 + slotIdx,
                atMs: ts,
                title: `حان وقت ${PRAYER_LABELS[key]}`,
                body: `${city.name} · ${voiceForPrayer.muezzin || voiceForPrayer.name} · حيّ على الصلاة`,
                resName: resForPrayer,
                route: '/prayer',
                kind: 'adhan',
                prayerKey: key,
                skipKey,
              });
            }
          });
        }

        if (alarms.length === 0) {
          await cancelNativeAlarms();
          return {
            granted: true,
            scheduledCount: 0,
            daysCovered: days,
            mode: 'native-local',
            message: 'لا توجد تنبيهات أذان مفعّلة للجدولة حاليًا.',
          };
        }

        const nativeResult = await scheduleNativeAlarms(alarms);
        if (nativeResult.ok) {
          if (!options.silent) {
            pushInboxNotification(
              'تم تفعيل الأذان الكامل',
              `جُدول ${nativeResult.scheduled} تنبيه أذان للأيام الـ ${days} القادمة في ${city.name} (مع تذكيرات أذكار نصية صامتة بدون صوت).`
            );
          }
          return {
            granted: true,
            scheduledCount: nativeResult.scheduled,
            daysCovered: days,
            mode: 'native-local',
            exactAlarmHint: nativeResult.exactAllowed
              ? undefined
              : 'يفضّل السماح بـ «التنبيهات الدقيقة» واستثناء التطبيق من تحسين البطارية لضمان العمل الفوري في الثانية المحددة.',
            message: `تمت جدولة ${nativeResult.scheduled} تنبيه أذان لـ ${days} أيام قادمة (الأذكار صامتة بدون صوت).`,
          };
        }
        // If native plugin unavailable (e.g. older build), fall through to Capacitor LocalNotifications
      }

      // iOS / Fallback Capacitor LocalNotifications with bundled local sounds
      await registerAdhanNotificationActions();

      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length > 0) {
        await LocalNotifications.cancel({ notifications: pending.notifications });
      }

      const notifications: Array<{
        id: number;
        title: string;
        body: string;
        channelId: string;
        sound?: string;
        actionTypeId?: string;
        extra?: Record<string, unknown>;
        schedule: { at: Date; allowWhileIdle?: boolean };
      }> = [];

      const isIos = Capacitor.getPlatform() === 'ios';

      for (let dayOffset = 0; dayOffset < days; dayOffset++) {
        const targetDate = new Date(now + dayOffset * 86_400_000);
        const pt = getPrayerTimes(
          lat,
          lng,
          prefs.method || city.method,
          tz,
          prefs.madhab,
          prefs.offsets,
          'arabic',
          targetDate
        );

        prayerKeys.forEach((key, slotIdx) => {
          if (!options.enabledPrayers[key]) return;
          const ts = pt.timestamps[key];
          const skipKey = buildSkipPrayerKey(ts, key);
          if (ts > now + 5_000) {
            const voiceForPrayer = resolveAdhanVoiceForPrayer(
              DEFAULT_ADHAN_VOICES,
              selectedVoiceId,
              key,
              prefs.prayerVoiceIds
            );
            const resForPrayer =
              key === 'fajr' && options.adhanResName
                ? options.adhanResName
                : resolveLocalAdhanResNameForPrayer(voiceForPrayer, key);
            const preTs = ts - PRE_ADHAN_LEAD_MS;
            if (preTs > now + 5_000) {
              notifications.push({
                id: 1500 + dayOffset * 10 + slotIdx,
                title: `باقي ١٠ دقائق على ${PRAYER_LABELS[key]}`,
                body: `${city.name} · يمكنك تخطي أذان هذه الصلاة أو إعادة التذكير`,
                channelId: PRE_ADHAN_CHANNEL_ID,
                actionTypeId: PRE_ADHAN_ACTION_TYPE_ID,
                extra: { type: 'pre_adhan', prayerKey: key, label: PRAYER_LABELS[key], skipKey },
                schedule: { at: new Date(preTs), allowWhileIdle: true },
              });
            }
            notifications.push({
              id: 1000 + dayOffset * 10 + slotIdx,
              title: `حان وقت ${PRAYER_LABELS[key]}`,
              body: `${city.name} · ${voiceForPrayer.muezzin || voiceForPrayer.name} · حيّ على الصلاة`,
              channelId: ANDROID_CHANNEL_ID,
              sound: isIos ? `${resForPrayer}_ios.caf` : undefined,
              actionTypeId: ADHAN_ACTION_TYPE_ID,
              extra: { type: 'adhan', prayerKey: key, label: PRAYER_LABELS[key], skipKey },
              schedule: { at: new Date(ts), allowWhileIdle: true },
            });
          }
        });

        if (options.azkarMorning) {
          const m = new Date(targetDate);
          m.setHours(6, 30, 0, 0);
          if (m.getTime() > now + 5_000) {
            notifications.push({
              id: 1000 + dayOffset * 10 + 7,
              title: LOCAL_AZKAR_AUDIO.morning.title,
              body: LOCAL_AZKAR_AUDIO.morning.body,
              channelId: ANDROID_CHANNEL_ID,
              sound: undefined,
              extra: { type: 'azkar', route: LOCAL_AZKAR_AUDIO.morning.route },
              schedule: { at: m, allowWhileIdle: true },
            });
          }
        }

        if (options.azkarEvening) {
          const e = new Date(targetDate);
          e.setHours(17, 15, 0, 0);
          if (e.getTime() > now + 5_000) {
            notifications.push({
              id: 1000 + dayOffset * 10 + 8,
              title: LOCAL_AZKAR_AUDIO.evening.title,
              body: LOCAL_AZKAR_AUDIO.evening.body,
              channelId: ANDROID_CHANNEL_ID,
              sound: undefined,
              extra: { type: 'azkar', route: LOCAL_AZKAR_AUDIO.evening.route },
              schedule: { at: e, allowWhileIdle: true },
            });
          }
        }
      }

      if (notifications.length > 0) {
        await LocalNotifications.schedule({ notifications });
        if (!options.silent) {
          pushInboxNotification(
            'تمت جدولة التنبيهات',
            `جُدول ${notifications.length} تنبيهًا للأيام الـ ${days} القادمة في ${city.name} (تذكيرات الأذكار نصية صامتة).`
          );
        }
      }

      return {
        granted: true,
        scheduledCount: notifications.length,
        daysCovered: days,
        mode: 'native-local',
        message: `تمت جدولة ${notifications.length} تنبيهًا لـ ${days} أيام قادمة (الأذكار صامتة بدون صوت).`,
      };
    } catch {
      return {
        granted: false,
        scheduledCount: 0,
        daysCovered: 0,
        mode: 'unavailable',
        message: 'تعذّرت جدولة التنبيهات المحلية على هذا الجهاز.',
      };
    }
  }

  if (typeof window !== 'undefined' && 'Notification' in window) {
    const res = await Notification.requestPermission();
    if (res !== 'granted') {
      return {
        granted: false,
        scheduledCount: 0,
        daysCovered: 0,
        mode: 'web-notification',
        message: 'تم رفض إذن إشعارات المتصفح. يمكنك تعديله من إعدادات المتصفح.',
      };
    }
    const activeCount =
      Object.values(options.enabledPrayers).filter(Boolean).length +
      (options.azkarMorning ? 1 : 0) +
      (options.azkarEvening ? 1 : 0);
    pushInboxNotification(
      'تنبيهات المتصفح مفعّلة',
      'تعمل تنبيهات الويب أثناء فتح التطبيق؛ لتنبيهات الخلفية الدائمة يُفضّل تطبيق أندرويد/آيفون.'
    );
    return {
      granted: true,
      scheduledCount: activeCount,
      daysCovered: 1,
      mode: 'web-notification',
      message:
        'تنبيهات المتصفح مفعّلة مع شريط تحكم الأذان الفوري أثناء بقاء التطبيق مفتوحًا.',
    };
  }

  return {
    granted: false,
    scheduledCount: 0,
    daysCovered: 0,
    mode: 'unavailable',
    message: 'هذا المتصفح لا يدعم واجهة الإشعارات.',
  };
}
