import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bell,
  Check,
  HardDrive,
  LogOut,
  MapPin,
  Palette,
  RefreshCw,
  Shield,
  Trash2,
  Type,
  User as UserIcon,
} from 'lucide-react';
import { BASMALAH_TEXT } from '../data/quranData';
import { SAKINA_THEME_OPTIONS, mapLegacyThemeToSakina } from '../design/theme';
import { toArabicDigits } from '../utils/arabicNumbers';
import { requestDeleteConfirmation } from '../components/ConfirmSheet';
import {
  AUDIO_CACHE_UPDATED_EVENT,
  clearAllCachedAudio,
  getCachedStorageBytes,
} from '../services/audioCache';
import { loadStoredPrayerPrefs } from '../services/prayerTimes';
import {
  getNotificationPermissionState,
  notifySystemEvent,
  planRollingNotifications,
  type NotificationPermissionState,
} from '../services/notificationPlanner';
import {
  refreshCurrentUserProfile,
  resendCurrentUserVerification,
} from '../services/firebase';
import {
  Button,
  ListGroup,
  ListRow,
  ScreenHeader,
  Segmented,
  Slider,
  Surface,
  Switch,
} from '../design/ui';
import { SyncCalibrationSheet } from '../components/SyncCalibrationSheet';
import { requestAndSaveCurrentLocation } from '../services/permissions';
import {
  buildVersionedFilename,
  canRequestInstallPackages,
  checkForLightweightUpdate,
  downloadAndInstallFullApk,
  formatMegabytes,
  getInstalledVersionInfo,
  installLightweightDeltaUpdate,
  isAppUpdateCheckApplicable,
  isDeltaUpdaterSupported,
  openInstallPermissionSettings,
  type DeltaProgressEvent,
  type UpdateEvaluation,
} from '../services/appUpdateChecker';
import { getLegalFontOption } from '../services/legalConfig';
import { normalizeReaderMode } from '../features/reader/readerPrefs';
import { sanitizeSafeHttpsUrl } from '../utils/universalShare';
import { usePlayerStore, useUiStore, useUserDataStore } from '../stores';

export const SettingsPage: React.FC = () => {
  const user = useUserDataStore((s) => s.user);
  const settings = useUserDataStore((s) => s.settings);
  const setUser = useUserDataStore((s) => s.setUser);
  const updateSettings = useUserDataStore((s) => s.updateSettings);

  const showToast = useUiStore((s) => s.showToast);
  const setAuthSheetOpen = useUiStore((s) => s.setAuthSheetOpen);
  const setLogoutModalOpen = useUiStore((s) => s.setLogoutModalOpen);
  const setLegalDoc = useUiStore((s) => s.setLegalDoc);

  const [cachedBytes, setCachedBytes] = useState(0);
  const [notifBusy, setNotifBusy] = useState(false);
  const [notifTestBusy, setNotifTestBusy] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermissionState>('prompt');
  const [locBusy, setLocBusy] = useState(false);
  const [calibOpen, setCalibOpen] = useState(false);
  const [btOpen, setBtOpen] = useState(false);
  const [verifyingBusy, setVerifyingBusy] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [installingUpdate, setInstallingUpdate] = useState(false);
  const [updateEval, setUpdateEval] = useState<UpdateEvaluation | null>(null);
  const [updateProgress, setUpdateProgress] = useState<DeltaProgressEvent | null>(null);
  const [installedVersion, setInstalledVersion] = useState<string>('');
  const [canInstallUnknown, setCanInstallUnknown] = useState<boolean | null>(null);

  const recitations = usePlayerStore((s) => s.recitations);
  const makerConfig = usePlayerStore((s) => s.makerConfig);
  const bundledCount = recitations.filter((r) => r.isBundled).length;
  const ownerFont = getLegalFontOption(makerConfig.readingFontFamily || 'amiri_quran');
  const showNativeUpdater = isAppUpdateCheckApplicable();
  const isAndroidNative = isDeltaUpdaterSupported();

  const activeThemeMode = mapLegacyThemeToSakina(settings.theme);

  useEffect(() => {
    let alive = true;
    const refreshBytes = () => {
      getCachedStorageBytes()
        .then((bytes) => {
          if (alive) setCachedBytes(bytes);
        })
        .catch((err) => {
          console.warn('[SettingsPage] failed to read cached audio bytes:', err);
        });
    };
    refreshBytes();
    window.addEventListener(AUDIO_CACHE_UPDATED_EVENT, refreshBytes);
    return () => {
      alive = false;
      window.removeEventListener(AUDIO_CACHE_UPDATED_EVENT, refreshBytes);
    };
  }, []);

  const handleClearCache = () => {
    requestDeleteConfirmation({
      title: 'مسح التخزين المؤقت',
      itemName: 'ذاكرة السور المحفوظة دون اتصال',
      freedBytes: cachedBytes,
      confirmLabel: 'مسح التخزين',
      onConfirm: async () => {
        await clearAllCachedAudio();
        setCachedBytes(0);
        showToast('تم تفريغ ذاكرة السور المحفوظة بنجاح', 'success');
      },
    });
  };

  useEffect(() => {
    let alive = true;
    void getNotificationPermissionState()
      .then((state) => {
        if (alive) setNotifPermission(state);
      })
      .catch((err) => {
        console.warn('[SettingsPage] failed to read notification permission:', err);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!showNativeUpdater) return;
    let alive = true;
    const refreshUpdaterState = () => {
      void getInstalledVersionInfo()
        .then((info) => {
          if (alive && info?.effectiveVersionName) {
            setInstalledVersion(info.effectiveVersionName);
          }
        })
        .catch((err) => {
          console.warn('[SettingsPage] failed to read installed version:', err);
        });
      if (isAndroidNative) {
        void canRequestInstallPackages()
          .then((allowed) => {
            if (alive) setCanInstallUnknown(allowed);
          })
          .catch((err) => {
            console.warn('[SettingsPage] failed to check install permission:', err);
          });
      }
    };
    refreshUpdaterState();
    const onVis = () => {
      if (document.visibilityState === 'visible') refreshUpdaterState();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [showNativeUpdater, isAndroidNative]);

  const syncNotificationsIfGranted = async (overrides?: {
    notifAdhan?: boolean;
    notifAzkarMorning?: boolean;
    notifAzkarEvening?: boolean;
  }) => {
    try {
      const state = await getNotificationPermissionState();
      setNotifPermission(state);
      if (state !== 'granted') return;
      const prefs = loadStoredPrayerPrefs();
      const nextAdhan = overrides?.notifAdhan ?? settings.notifAdhan;
      const nextMorning = overrides?.notifAzkarMorning ?? settings.notifAzkarMorning;
      const nextEvening = overrides?.notifAzkarEvening ?? settings.notifAzkarEvening;
      await planRollingNotifications({
        enabledPrayers: nextAdhan ? prefs.enabledPrayers : {},
        azkarMorning: nextMorning,
        azkarEvening: nextEvening,
        days: 7,
      });
    } catch (err) {
      console.warn('[SettingsPage] failed to sync notifications:', err);
      showToast('تعذّر تحديث جدولة التنبيهات الآن.', 'warning');
    }
  };

  const handleScheduleNotifications = async () => {
    setNotifBusy(true);
    try {
      const prefs = loadStoredPrayerPrefs();
      const res = await planRollingNotifications({
        enabledPrayers: settings.notifAdhan ? prefs.enabledPrayers : {},
        azkarMorning: settings.notifAzkarMorning,
        azkarEvening: settings.notifAzkarEvening,
        days: 7,
      });
      setNotifPermission(await getNotificationPermissionState());
      showToast(res.message, res.granted ? 'success' : 'warning');
    } finally {
      setNotifBusy(false);
    }
  };

  const handleSendTestNotification = async () => {
    setNotifTestBusy(true);
    try {
      const delivered = await notifySystemEvent(
        'تنبيه تجريبي · سكينة',
        'تنبيهات القارئ فريد حسين تعمل بنجاح وتم حفظ هذا التنبيه في سجلك.',
        { tag: 'fareed-test-notification' }
      );
      setNotifPermission(await getNotificationPermissionState());
      showToast(
        delivered
          ? 'تم إرسال التنبيه التجريبي وحفظه في سجل التنبيهات.'
          : 'تم تسجيل التنبيه في السجل. فعّل إذن الإشعارات ليظهر على شاشة الجهاز.',
        delivered ? 'success' : 'info'
      );
    } finally {
      setNotifTestBusy(false);
    }
  };

  const handleRequestLocation = async () => {
    setLocBusy(true);
    try {
      const res = await requestAndSaveCurrentLocation();
      showToast(res.message, res.granted ? 'success' : 'warning');
    } finally {
      setLocBusy(false);
    }
  };

  const handleResendVerification = async () => {
    setVerifyingBusy(true);
    try {
      await resendCurrentUserVerification();
      showToast('تم إرسال رابط التفعيل إلى بريدك الإلكتروني', 'success');
    } catch (err) {
      console.warn('[SettingsPage] failed to resend verification email:', err);
      showToast('تعذر إرسال رابط التفعيل الآن', 'danger');
    } finally {
      setVerifyingBusy(false);
    }
  };

  const handleCheckVerified = async () => {
    setVerifyingBusy(true);
    try {
      const updated = await refreshCurrentUserProfile();
      if (updated) {
        setUser(updated);
        showToast(
          updated.emailVerified
            ? 'تم توثيق بريدك الإلكتروني بنجاح'
            : 'لم يُفعَّل البريد بعد؛ افتح الرسالة في بريدك أولًا',
          updated.emailVerified ? 'success' : 'warning'
        );
      }
    } catch (err) {
      console.warn('[SettingsPage] failed to refresh verification status:', err);
      showToast('تعذر التحقق من حالة التفعيل الآن', 'danger');
    } finally {
      setVerifyingBusy(false);
    }
  };

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    setUpdateProgress(null);
    try {
      const res = await checkForLightweightUpdate();
      if (res.ok && res.evaluation) {
        setUpdateEval(res.evaluation);
        showToast(res.evaluation.message, res.evaluation.status === 'up_to_date' ? 'success' : 'info');
      } else {
        showToast(res.error || 'تعذر التحقق من التحديثات الآن.', 'warning');
      }
    } catch (err) {
      console.warn('[SettingsPage] update check failed:', err);
      showToast('تعذر التحقق من التحديثات الآن.', 'warning');
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleApplyDeltaUpdate = async () => {
    if (!updateEval) return;
    setInstallingUpdate(true);
    try {
      const res =
        updateEval.status === 'full_apk_required' && isDeltaUpdaterSupported()
          ? await downloadAndInstallFullApk(updateEval, (evt) => {
              setUpdateProgress(evt);
            })
          : await installLightweightDeltaUpdate(updateEval, (evt) => {
              setUpdateProgress(evt);
            });
      if ('needsPermission' in res && res.needsPermission) {
        showToast(res.message, 'warning', 6500, {
          label: 'فتح الإذن',
          onClick: () => {
            void openInstallPermissionSettings().catch((err) => {
              console.warn('[SettingsPage] failed to open install permission settings:', err);
              showToast('تعذّر فتح شاشة الأذونات تلقائيًا.', 'warning');
            });
          },
        });
        return;
      }
      showToast(res.message, res.ok ? 'success' : 'warning');
    } catch (err) {
      console.warn('[SettingsPage] update install failed:', err);
      showToast('تعذّر تنزيل أو تثبيت التحديث الآن.', 'danger');
    } finally {
      setInstallingUpdate(false);
    }
  };

  const formatStorageLabel = (bytes: number) => {
    if (bytes <= 0) return 'لا توجد تلاوات محفوظة';
    const mb = (bytes / (1024 * 1024)).toFixed(1);
    return `${toArabicDigits(mb, settings.digitsMode)} ميجابايت`;
  };

  const readingModeValue = normalizeReaderMode(settings.readingMode);

  return (
    <div className="min-h-dvh flex flex-col overflow-x-clip">
      <ScreenHeader title="الإعدادات" backTo="/more" />

      <div className="max-w-3xl w-full mx-auto px-4 py-4 space-y-5">
        {/* 1. Light Identity Themes (Live Previews) */}
        <Surface variant="default" padding="md" className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--primary)]">
            <Palette className="w-4 h-4" />
            <span>المظهر والسمات</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {SAKINA_THEME_OPTIONS.map((t) => {
              const active = activeThemeMode === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updateSettings({ theme: t.id })}
                  className={`p-3 rounded-lg border text-start transition-colors cursor-pointer space-y-2.5 ${
                    active
                      ? 'bg-[var(--primary-tint)] border-[var(--primary)]'
                      : 'bg-[var(--surface-2)] border-[var(--line)] hover:border-[var(--line-strong)]'
                  }`}
                >
                  {/* Live mini-screen swatch preview */}
                  <div
                    className="h-14 w-full rounded-md border p-2 flex flex-col justify-between overflow-hidden"
                    style={{ backgroundColor: t.canvas, borderColor: t.line }}
                    aria-hidden="true"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="h-2.5 w-14 rounded-full"
                        style={{ backgroundColor: t.primary }}
                      />
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: t.light }}
                      />
                    </div>
                    <div
                      className="h-6 w-full rounded-sm border px-2 flex items-center gap-2"
                      style={{ backgroundColor: t.surface, borderColor: t.line }}
                    >
                      <span className="h-1.5 w-10 rounded-full" style={{ backgroundColor: t.ink }} />
                      <span className="h-1.5 w-8 rounded-full opacity-60" style={{ backgroundColor: t.ink2 }} />
                    </div>
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--ink)]">{t.label}</span>
                      {active && <Check className="w-4 h-4 text-[var(--primary)] shrink-0" />}
                    </div>
                    <p className="text-xs text-[var(--ink-2)] leading-snug">{t.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </Surface>

        {/* 2. Mushaf Typography & Digits */}
        <Surface variant="default" padding="md" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--primary)]">
              <Type className="w-4 h-4" />
              <span>خط المصحف والأرقام</span>
            </div>
            <span className="text-xs font-semibold tabular-nums text-[var(--primary)]">
              {toArabicDigits(Math.round(settings.fontSizeScale * 100), settings.digitsMode)}٪
            </span>
          </div>

          <Slider
            min={0.85}
            max={1.45}
            step={0.05}
            value={settings.fontSizeScale}
            showSteppers
            ariaLabel="حجم خط المصحف"
            onChange={(val) => updateSettings({ fontSizeScale: val })}
          />

          <div className="p-4 rounded-md bg-[var(--surface-2)] border border-[color-mix(in_srgb,var(--gold)_32%,var(--line))] text-center space-y-1.5">
            <p
              style={{
                fontFamily: ownerFont.cssFamily,
                fontSize: `${1.25 * settings.fontSizeScale}rem`,
              }}
              className="text-[var(--ink)] leading-loose"
            >
              {BASMALAH_TEXT}
            </p>
            <p className="text-xs text-[var(--ink-2)]">
              الخط المعتمد من إدارة المنصة: <span className="font-semibold text-[var(--primary)]">{ownerFont.label}</span> · يمكنك تعديل الحجم والنمط بحرية
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs text-[var(--ink-2)]">نمط قراءة المصحف الافتراضي</span>
            <Segmented
              value={readingModeValue}
              onChange={(val) => updateSettings({ readingMode: val })}
              ariaLabel="نمط قراءة المصحف"
              className="w-full"
              options={[
                { value: 'flow', label: 'متصل' },
                { value: 'pages', label: 'صفحات' },
                { value: 'ayah', label: 'آية بآية' },
              ]}
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs text-[var(--ink-2)]">نمط الأرقام في الواجهة</span>
            <Segmented
              value={settings.digitsMode}
              onChange={(val) => updateSettings({ digitsMode: val })}
              ariaLabel="نمط الأرقام"
              className="w-full"
              options={[
                { value: 'arabic', label: 'أرقام عربية (١٢٣)' },
                { value: 'latin', label: 'أرقام لاتينية (123)' },
              ]}
            />
          </div>
        </Surface>

        {/* 3. Audio, Interactions & Downloads */}
        <ListGroup title="التلاوة والتنزيل">
          <ListRow
            title="تشغيل السورة التالية تلقائيًا"
            subtitle="الانتقال للسورة التالية عند انتهاء التلاوة"
            trailing={
              <Switch
                checked={settings.autoPlayNextSurah}
                onChange={(v) => updateSettings({ autoPlayNextSurah: v })}
                ariaLabel="تشغيل السورة التالية تلقائيًا"
              />
            }
          />
          <ListRow
            title="التمرير التلقائي للآية النشطة"
            subtitle="تتبّع الآية المتلوة تلقائيًا أثناء التشغيل"
            trailing={
              <Switch
                checked={settings.autoScrollToAyah}
                onChange={(v) => updateSettings({ autoScrollToAyah: v })}
                ariaLabel="التمرير التلقائي للآية"
              />
            }
          />
          <ListRow
            title="التنزيل عبر الواي فاي فقط"
            subtitle="الحفاظ على باقة بيانات الهاتف"
            trailing={
              <Switch
                checked={settings.downloadWifiOnly}
                onChange={(v) => updateSettings({ downloadWifiOnly: v })}
                ariaLabel="التنزيل عبر الواي فاي فقط"
              />
            }
          />
          <ListRow
            title="الاهتزاز اللمسي اللطيف"
            trailing={
              <Switch
                checked={settings.hapticsEnabled}
                onChange={(v) => updateSettings({ hapticsEnabled: v })}
                ariaLabel="الاهتزاز اللمسي"
              />
            }
          />
          <ListRow
            title="نقرة المسبحة والأذكار"
            trailing={
              <Switch
                checked={settings.masbahaSoundEnabled}
                onChange={(v) => updateSettings({ masbahaSoundEnabled: v })}
                ariaLabel="نقرة المسبحة"
              />
            }
          />
          <ListRow
            title="إيقاف الصوت بضغطتين على زر الطاقة"
            subtitle="يوقف الأذان والتلاوة فورًا في أندرويد (وفي المتصفح عبر قفل/فتح الشاشة مرتين أو زر Escape مرتين)"
            trailing={
              <Switch
                checked={settings.doublePowerSilenceEnabled !== false}
                onChange={(v) => updateSettings({ doublePowerSilenceEnabled: v })}
                ariaLabel="إيقاف الصوت بضغطتين على زر الطاقة"
              />
            }
          />
        </ListGroup>

        {/* 4. Notifications */}
        <Surface variant="default" padding="md" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--primary)]">
              <Bell className="w-4 h-4" />
              <span>الإشعارات والتنبيهات</span>
            </div>
            <span
              className={`text-xs font-semibold ${
                notifPermission === 'granted'
                  ? 'text-[var(--primary)]'
                  : notifPermission === 'denied'
                    ? 'text-[var(--danger)]'
                    : 'text-[var(--ink-2)]'
              }`}
            >
              {notifPermission === 'granted'
                ? 'مفعّلة على الجهاز'
                : notifPermission === 'denied'
                  ? 'محظورة من المتصفح'
                  : notifPermission === 'unsupported'
                    ? 'السجل الداخلي متاح'
                    : 'بانتظار التفعيل'}
            </span>
          </div>

          {notifPermission === 'denied' && (
            <p className="text-xs text-[var(--danger)] bg-[var(--danger-tint)] border border-[var(--danger)] rounded-md px-3 py-2 leading-relaxed">
              إشعارات المتصفح مرفوضة حاليًا. افتح إعدادات الموقع في المتصفح واسمح بالإشعارات ليصلك الأذان وتذكير الأذكار في موعدهما.
            </p>
          )}

          <ListGroup>
            <ListRow
              title="تنبيهات مواقيت الصلاة"
              subtitle="تُحدَّث الجدولة تلقائيًا عند التغيير"
              trailing={
                <Switch
                  checked={settings.notifAdhan}
                  onChange={(v) => {
                    updateSettings({ notifAdhan: v });
                    void syncNotificationsIfGranted({ notifAdhan: v });
                  }}
                  ariaLabel="تنبيهات مواقيت الصلاة"
                />
              }
            />
            <ListRow
              title="تذكير أذكار الصباح (نصي صامت)"
              subtitle="بدون صوت مزعج"
              trailing={
                <Switch
                  checked={settings.notifAzkarMorning}
                  onChange={(v) => {
                    updateSettings({ notifAzkarMorning: v });
                    void syncNotificationsIfGranted({ notifAzkarMorning: v });
                  }}
                  ariaLabel="تذكير أذكار الصباح"
                />
              }
            />
            <ListRow
              title="تذكير أذكار المساء (نصي صامت)"
              subtitle="بدون صوت مزعج"
              trailing={
                <Switch
                  checked={settings.notifAzkarEvening}
                  onChange={(v) => {
                    updateSettings({ notifAzkarEvening: v });
                    void syncNotificationsIfGranted({ notifAzkarEvening: v });
                  }}
                  ariaLabel="تذكير أذكار المساء"
                />
              }
            />
            <ListRow
              title="التلاوات المنشورة حديثًا"
              trailing={
                <Switch
                  checked={settings.notifNewRecitations}
                  onChange={(v) => updateSettings({ notifNewRecitations: v })}
                  ariaLabel="إشعارات التلاوات الجديدة"
                />
              }
            />
          </ListGroup>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Button
              variant="secondary"
              fullWidth
              loading={locBusy}
              icon={<MapPin className="w-4 h-4" />}
              onClick={handleRequestLocation}
            >
              تحديد الموقع (للمواقيت والقبلة)
            </Button>
            <Button
              variant="primary"
              fullWidth
              disabled={notifBusy}
              icon={<Bell className="w-4 h-4" />}
              onClick={handleScheduleNotifications}
            >
              {notifBusy
                ? 'جاري التحديث...'
                : `جدولة التنبيهات (${toArabicDigits(7, settings.digitsMode)} أيام)`}
            </Button>
          </div>
          <Button
            variant="ghost"
            fullWidth
            loading={notifTestBusy}
            icon={<Check className="w-4 h-4" />}
            onClick={handleSendTestNotification}
          >
            إرسال تنبيه تجريبي وحفظه في السجل
          </Button>
        </Surface>

        {/* 5. Collapsible Bluetooth Sync Calibration */}
        <Surface variant="default" padding="md" className="space-y-3">
          <button
            type="button"
            onClick={() => setBtOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-3 text-start cursor-pointer"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--primary)]">
              <Activity className="w-4 h-4" />
              <span>معايرة تزامن البلوتوث</span>
            </div>
            <span className="text-xs text-[var(--ink-2)] tabular-nums" dir="ltr">
              {settings.syncOffsetMs > 0 ? `+${settings.syncOffsetMs}` : settings.syncOffsetMs} ms
            </span>
          </button>

          {btOpen && (
            <div className="pt-2 border-t border-[var(--line)] space-y-3">
              <p className="text-xs text-[var(--ink-2)]">
                عدّل التوقيت بالملي ثانية لمطابقة تظليل الآيات إذا كنت تستخدم سماعات لاسلكية ذات تأخير صوتي.
              </p>
              <Button variant="secondary" fullWidth onClick={() => setCalibOpen(true)}>
                فتح أداة المعايرة الدقيقة
              </Button>
            </div>
          )}
        </Surface>

        {/* 6. Offline Storage & Bundled Shareable Library */}
        <Surface variant="default" padding="md" className="space-y-3 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--primary)]">
              <HardDrive className="w-4 h-4 shrink-0" />
              <span>التخزين المحلي والمكتبة المضمّنة</span>
            </div>
            <span className="text-xs text-[var(--ink-2)] tabular-nums">
              {formatStorageLabel(cachedBytes)}
            </span>
          </div>

          <div className="rounded-sm bg-[var(--surface-2)] border border-[var(--line)] p-3 text-xs text-[var(--ink-2)] leading-relaxed space-y-1">
            <p className="font-semibold text-[var(--ink)]">
              تلاوات مضمّنة داخل التطبيق ({toArabicDigits(bundledCount, settings.digitsMode)})
            </p>
            <p>
              السور المضمّنة (مثل سورة الإنسان) وأصوات الأذان تعمل فورًا بدون إنترنت وتنتقل تلقائيًا عند مشاركة ملف APK، بينما لا ينتقل حسابك أو بياناتك الخاصة أبدًا.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="danger"
              size="sm"
              disabled={cachedBytes === 0}
              icon={<Trash2 className="w-4 h-4" />}
              onClick={handleClearCache}
            >
              تفريغ التنزيلات المؤقتة
            </Button>
          </div>
        </Surface>

        {/* 6.5 Lightweight In-Place Delta Updates (Native/Desktop apps only) */}
        {showNativeUpdater && (
          <Surface variant="default" padding="md" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--primary)]">
                <RefreshCw className={`w-4 h-4 ${checkingUpdate ? 'animate-spin' : ''}`} />
                <span>التحديثات وإذن التثبيت</span>
              </div>
              <span className="text-xs text-[var(--ink-2)] tabular-nums" dir="ltr">
                {installedVersion ? `v${installedVersion}` : `${toArabicDigits('3–4', settings.digitsMode)} م.ب`}
              </span>
            </div>

            <p className="text-xs text-[var(--ink-2)] leading-relaxed">
              يتحقق التطبيق تلقائيًا من التحديثات الجديدة ويرسل لك إشعارًا فوريًا عند صدور أي نسخة أحدث، مع إمكانية التنزيل والتثبيت وإعادة التشغيل التلقائي مباشرة من داخل التطبيق.
            </p>

            {isAndroidNative && canInstallUnknown !== null && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] p-3 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <p className="font-semibold text-[var(--ink)]">
                    السماح بتثبيت التطبيقات للتحديث
                  </p>
                  <p className={canInstallUnknown ? 'text-[var(--primary)]' : 'text-[var(--ink-2)]'}>
                    {canInstallUnknown
                      ? 'مفعّل — يمكن للتطبيق تثبيت التحديثات مباشرة'
                      : 'غير مفعّل — اسمح للتطبيق بتثبيت التحديثات من إعدادات الجهاز'}
                  </p>
                </div>
                <Button
                  variant={canInstallUnknown ? 'ghost' : 'primary'}
                  size="sm"
                  icon={<Shield className="w-4 h-4" />}
                  onClick={async () => {
                    try {
                      const opened = await openInstallPermissionSettings();
                      if (!opened) {
                        showToast(
                          'تعذّر فتح شاشة الأذونات تلقائيًا. فعّل «تثبيت التطبيقات غير المعروفة» من إعدادات الهاتف.',
                          'warning'
                        );
                      }
                    } catch (err) {
                      console.warn('[SettingsPage] openInstallPermissionSettings error:', err);
                      showToast(
                        'تعذّر فتح شاشة الأذونات تلقائيًا. فعّل «تثبيت التطبيقات غير المعروفة» من إعدادات الهاتف.',
                        'warning'
                      );
                    }
                  }}
                >
                  {canInstallUnknown ? 'إدارة الإذن' : 'تفعيل الإذن الآن'}
                </Button>
              </div>
            )}

            {updateEval && (
              <div className="rounded-sm bg-[var(--surface-2)] border border-[var(--line)] p-3 space-y-2 text-xs">
                <p className="font-semibold text-[var(--ink)]">{updateEval.message}</p>
                {updateEval.releaseNotes && (
                  <p className="text-[var(--ink-2)] leading-relaxed whitespace-pre-line">
                    {updateEval.releaseNotes}
                  </p>
                )}
                {updateProgress && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[var(--ink-2)]">
                      <span>{updateProgress.label}</span>
                      <span className="tabular-nums">{toArabicDigits(updateProgress.percent, settings.digitsMode)}٪</span>
                    </div>
                    <div className="h-2 rounded-full bg-[var(--line)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--primary)] transition-all"
                        style={{ width: `${updateProgress.percent}%` }}
                      />
                    </div>
                  </div>
                )}
                {updateEval.status === 'delta_available' && (
                  <Button
                    variant="primary"
                    size="sm"
                    loading={installingUpdate}
                    onClick={handleApplyDeltaUpdate}
                  >
                    تثبيت التحديث الخفيف الآن
                    {updateEval.deltaBytes > 0 ? ` (${formatMegabytes(updateEval.deltaBytes)} م.ب)` : ''}
                  </Button>
                )}
                {updateEval.status === 'full_apk_required' && (
                  <div className="flex flex-wrap items-center gap-2">
                    {isDeltaUpdaterSupported() && updateEval.fullApkSha256 ? (
                      <Button
                        variant="primary"
                        size="sm"
                        loading={installingUpdate}
                        onClick={handleApplyDeltaUpdate}
                      >
                        تنزيل وتثبيت التحديث مباشرة
                      </Button>
                    ) : sanitizeSafeHttpsUrl(updateEval.fullApkUrl) ? (
                      <a
                        href={sanitizeSafeHttpsUrl(updateEval.fullApkUrl) || '#'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[var(--primary)] font-semibold underline"
                      >
                        {`تنزيل ${buildVersionedFilename('android', updateEval.latestVersionName)}`}
                      </a>
                    ) : (
                      <span className="text-[var(--ink-2)]">
                        لا يتوفر رابط تنزيل مباشر لهذا الإصدار حاليًا.
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            <Button
              variant="secondary"
              size="sm"
              loading={checkingUpdate}
              icon={<RefreshCw className="w-4 h-4" />}
              onClick={handleCheckUpdate}
            >
              التحقق من وجود تحديث الآن
            </Button>
          </Surface>
        )}

        {/* 7. Account, Cloud Sync & Legal */}
        <Surface variant="default" padding="md" className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--primary)]">
            <Shield className="w-4 h-4" />
            <span>الحساب والمزامنة السحابية</span>
          </div>

          {user ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-md bg-[var(--surface-2)] border border-[var(--line)]">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--ink)] truncate">
                    {user.displayName || 'مستخدم مسجّل'}
                  </div>
                  <div className="text-xs text-[var(--ink-2)] truncate">
                    {user.email} · المزامنة السحابية مفعّلة تلقائيًا
                  </div>
                </div>
                <Button
                  variant="danger"
                  size="sm"
                  icon={<LogOut className="w-4 h-4" />}
                  onClick={() => setLogoutModalOpen(true)}
                >
                  الخروج / الحذف
                </Button>
              </div>

              {user.providerId === 'password' && user.emailVerified === false && (
                <Surface variant="inset" padding="sm" className="space-y-2 border-[var(--gold)]">
                  <p className="text-xs text-[var(--ink)] leading-relaxed">
                    بريدك الإلكتروني غير مفعّل بعد؛ افتح رسالة التفعيل المرسلة لبريدك لاستكمال توثيق الحساب.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={verifyingBusy}
                      onClick={handleResendVerification}
                    >
                      إعادة إرسال الرابط
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={verifyingBusy}
                      onClick={handleCheckVerified}
                    >
                      تحققتُ بالفعل
                    </Button>
                  </div>
                </Surface>
              )}
            </div>
          ) : (
            <Button
              variant="secondary"
              fullWidth
              icon={<UserIcon className="w-4 h-4" />}
              onClick={() => setAuthSheetOpen(true)}
            >
              تسجيل الدخول لمزامنة العلامات والسجل
            </Button>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <Button variant="secondary" size="sm" onClick={() => setLegalDoc('privacy')}>
              سياسة الخصوصية
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setLegalDoc('terms')}>
              شروط الاستخدام
            </Button>
          </div>
        </Surface>
      </div>

      <SyncCalibrationSheet
        open={calibOpen}
        onClose={() => setCalibOpen(false)}
        syncOffsetMs={settings.syncOffsetMs}
        digitsMode={settings.digitsMode}
        onSaveOffset={(offsetMs) => updateSettings({ syncOffsetMs: offsetMs })}
      />
    </div>
  );
};
