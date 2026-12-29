import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Bell,
  BellOff,
  Calendar,
  Compass,
  MapPin,
  Play,
  SlidersHorizontal,
  Square,
  Volume2,
} from 'lucide-react';
import {
  PRAYER_PREFS_STORAGE_KEY,
  getHijriDateInfo,
  getPrayerTimes,
  getQiblaBearing,
  getResolvedCityFromPrefs,
  loadStoredPrayerPrefs,
  searchGlobalCities,
  type PrayerCity,
  type PrayerNameKey,
  type StoredPrayerPrefs,
} from '../services/prayerTimes';
import {
  planRollingNotifications,
  triggerWebAdhanNotification,
} from '../services/notificationPlanner';
import {
  getAdhanVoiceRatings,
  isFajrOnlyVoice,
  resolveActiveAdhanVoice,
  resolveAdhanVoiceForPrayer,
  resolveLocalAdhanResNameForPrayer,
  setAdhanVoiceRating,
} from '../data/adhanVoices';
import {
  getNativeAlarmPermissions,
  isAndroidNative,
  openBatteryOptimizationSettings,
  openExactAlarmSettings,
  playNativeLocalAlarm,
  type NativeAlarmPermissions,
} from '../services/nativeAdhan';
import {
  PRAYER_PREFS_UPDATED_EVENT,
  requestAndSaveCurrentLocation,
} from '../services/permissions';
import { adhanEngine, type AdhanPlaybackState } from '../services/adhanEngine';
import type { AdhanCategory, AdhanVoice } from '../types';
import { toArabicDigits } from '../utils/arabicNumbers';
import { triggerHaptic } from '../platform';
import {
  Button,
  IconButton,
  ListGroup,
  ListRow,
  ScreenHeader,
  Surface,
} from '../design/ui';
import { usePlayerStore, useUiStore, useUserDataStore } from '../stores';
import { PRAYER_LIST } from '../features/prayer/prayerConstants';
import { AdhanVoiceSheet } from '../features/prayer/AdhanVoiceSheet';
import { PrayerCitySheet } from '../features/prayer/PrayerCitySheet';
import { PrayerMethodSheet } from '../features/prayer/PrayerMethodSheet';

export const PrayerTimesPage: React.FC = () => {
  const navigate = useNavigate();
  const settings = useUserDataStore((s) => s.settings);
  const updateSettings = useUserDataStore((s) => s.updateSettings);
  const adhanVoices = usePlayerStore((s) => s.adhanVoices);
  const selectedAdhanVoiceId = usePlayerStore((s) => s.selectedAdhanVoiceId);
  const setSelectedAdhanVoiceId = usePlayerStore((s) => s.setSelectedAdhanVoiceId);
  const showToast = useUiStore((s) => s.showToast);

  const [prefs, setPrefs] = useState<StoredPrayerPrefs>(() => loadStoredPrayerPrefs());
  const [nowTick, setNowTick] = useState(() => new Date());
  const [citySheetOpen, setCitySheetOpen] = useState(false);
  const [methodSheetOpen, setMethodSheetOpen] = useState(false);
  const [adhanSheetOpen, setAdhanSheetOpen] = useState(false);
  const [adhanCategory, setAdhanCategory] = useState<'all' | 'top_rated' | AdhanCategory>('all');
  const [adhanTargetPrayer, setAdhanTargetPrayer] = useState<'default' | PrayerNameKey>('default');
  const [voiceRatings, setVoiceRatings] = useState<Record<string, number>>(() =>
    getAdhanVoiceRatings()
  );
  const [adhanState, setAdhanState] = useState<AdhanPlaybackState>(() => adhanEngine.getState());
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState<PrayerCity[]>([]);
  const [manualLat, setManualLat] = useState('30.0444');
  const [manualLng, setManualLng] = useState('31.2357');
  const [schedulingNotif, setSchedulingNotif] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    const onPrefsUpdated = () => setPrefs(loadStoredPrayerPrefs());
    window.addEventListener(PRAYER_PREFS_UPDATED_EVENT, onPrefsUpdated);
    return () => window.removeEventListener(PRAYER_PREFS_UPDATED_EVENT, onPrefsUpdated);
  }, []);

  useEffect(() => {
    return adhanEngine.subscribe(setAdhanState);
  }, []);

  const enabledAdhanVoices = useMemo(
    () => adhanVoices.filter((v) => v.enabled !== false),
    [adhanVoices]
  );

  const activeAdhanVoice = useMemo(
    () => resolveActiveAdhanVoice(adhanVoices, selectedAdhanVoiceId),
    [adhanVoices, selectedAdhanVoiceId]
  );

  const isTargetNonFajr =
    adhanTargetPrayer !== 'default' && adhanTargetPrayer !== 'fajr';

  const filteredAdhanVoices = useMemo(() => {
    const base = enabledAdhanVoices.filter((v) =>
      isTargetNonFajr ? !isFajrOnlyVoice(v) : true
    );
    if (adhanCategory === 'top_rated') {
      return [...base].sort((a, b) => (voiceRatings[b.id] || 0) - (voiceRatings[a.id] || 0));
    }
    return adhanCategory === 'all'
      ? base
      : base.filter((v) => v.category === adhanCategory);
  }, [enabledAdhanVoices, adhanCategory, isTargetNonFajr, voiceRatings]);

  const handleRateVoice = (voiceId: string, stars: number) => {
    const current = voiceRatings[voiceId] || 0;
    const nextStars = current === stars ? 0 : stars;
    const updated = setAdhanVoiceRating(voiceId, nextStars);
    setVoiceRatings(updated);
    triggerHaptic('light', settings.hapticsEnabled);
  };

  const [nativePerms, setNativePerms] = useState<NativeAlarmPermissions | null>(null);
  const permRefreshTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isAndroidNative()) return undefined;
    let active = true;
    getNativeAlarmPermissions()
      .then((perms) => {
        if (active) setNativePerms(perms);
      })
      .catch((err) => {
        console.warn('[PrayerTimesPage] getNativeAlarmPermissions failed:', err);
      });
    return () => {
      active = false;
      if (permRefreshTimerRef.current !== null) {
        window.clearTimeout(permRefreshTimerRef.current);
        permRefreshTimerRef.current = null;
      }
    };
  }, []);

  const handlePreviewVoice = (voice: AdhanVoice) => {
    const isPlayingThis =
      adhanState.visible && adhanState.voice?.id === voice.id && adhanState.isPlaying;
    if (isPlayingThis) {
      adhanEngine.stop();
      return;
    }
    void adhanEngine.playAdhan(voice, {
      label: `معاينة: ${voice.name}`,
      isTest: true,
    });
  };

  const savePrefs = (updater: (prev: StoredPrayerPrefs) => StoredPrayerPrefs) => {
    const next = updater(prefs);
    setPrefs(next);
    try {
      localStorage.setItem(PRAYER_PREFS_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(PRAYER_PREFS_UPDATED_EVENT));
    } catch (err) {
      console.warn('[PrayerTimesPage] failed to save prayer prefs:', err);
    }
  };

  const handleAssignVoice = (voice: AdhanVoice, fajrOnly: boolean) => {
    triggerHaptic('light', settings.hapticsEnabled);
    if (adhanTargetPrayer === 'default') {
      setSelectedAdhanVoiceId(voice.id);
      showToast(
        fajrOnly
          ? `تم اختيار ${voice.name} (سيُستخدم للفجر فقط تلقائيًا)`
          : `تم اعتماد: ${voice.name}`,
        'success'
      );
    } else {
      const pLabel = PRAYER_LIST.find((x) => x.key === adhanTargetPrayer)?.label || '';
      savePrefs((prev) => ({
        ...prev,
        prayerVoiceIds: {
          ...(prev.prayerVoiceIds || {}),
          [adhanTargetPrayer]: voice.id,
        },
      }));
      showToast(`تم تعيين ${voice.muezzin || voice.name} لصلاة ${pLabel}`, 'success');
    }
  };

  useEffect(() => {
    const tick = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      setNowTick(new Date());
    };
    const id = window.setInterval(tick, 10_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  useEffect(() => {
    if (!citySheetOpen) return;
    let active = true;
    searchGlobalCities(cityQuery, 30)
      .then((res) => {
        if (active) setCityResults(res);
      })
      .catch((err) => {
        console.warn('[PrayerTimesPage] searchGlobalCities failed:', err);
        if (active) setCityResults([]);
      });
    return () => {
      active = false;
    };
  }, [cityQuery, citySheetOpen]);

  const selectedCity = getResolvedCityFromPrefs(prefs);
  const lat = prefs.customCoords ? prefs.customCoords.lat : selectedCity.latitude;
  const lng = prefs.customCoords ? prefs.customCoords.lng : selectedCity.longitude;
  const timeZone = prefs.customCoords ? prefs.customCoords.timeZone : selectedCity.timeZone;

  const prayerData = useMemo(
    () =>
      getPrayerTimes(
        lat,
        lng,
        prefs.method || selectedCity.method,
        timeZone,
        prefs.madhab,
        prefs.offsets,
        settings.digitsMode,
        nowTick
      ),
    [
      lat,
      lng,
      prefs.method,
      selectedCity.method,
      timeZone,
      prefs.madhab,
      prefs.offsets,
      settings.digitsMode,
      nowTick,
    ]
  );

  const hijri = useMemo(
    () => getHijriDateInfo(nowTick, settings.digitsMode),
    [nowTick, settings.digitsMode]
  );

  const qibla = useMemo(() => getQiblaBearing(lat, lng), [lat, lng]);

  const handleTestAdhanAlert = async (prayerKey: PrayerNameKey = 'dhuhr') => {
    triggerHaptic('medium', settings.hapticsEnabled);
    const voiceForTest = resolveAdhanVoiceForPrayer(
      adhanVoices,
      selectedAdhanVoiceId,
      prayerKey,
      prefs.prayerVoiceIds
    );
    const prayerLabel = PRAYER_LIST.find((p) => p.key === prayerKey)?.label || prayerData.nextPrayer;
    if (isAndroidNative()) {
      const ok = await playNativeLocalAlarm({
        resName: resolveLocalAdhanResNameForPrayer(voiceForTest, prayerKey),
        title: `حان وقت الأذان (تجربة) · ${prayerLabel}`,
        body: `${voiceForTest.name} · أذان كامل محلي بأزرار إيقاف وتأجيل`,
        route: '/prayer',
        kind: 'adhan',
        prayerKey,
      });
      if (ok) {
        showToast('بدأ تشغيل الأذان المحلي الكامل في شريط الإشعارات — يمكنك الإيقاف أو التأجيل منه.', 'success');
        return;
      }
    }
    const notifShown = await triggerWebAdhanNotification(
      'حان وقت الأذان (تجربة)',
      `${voiceForTest.name} · تحكم بالإيقاف أو التأجيل من الشريط`,
      { onClick: () => navigate('/prayer') }
    );
    const playback = await adhanEngine.playAdhan(voiceForTest, {
      label: `تجربة: ${prayerLabel}`,
      isTest: true,
    });
    if (playback.blocked) {
      showToast('اضغط «تشغيل» في شريط التحكم بالأعلى لسماع الأذان.', 'warning');
    } else if (notifShown) {
      showToast('تم إرسال الإشعار مع تشغيل الأذان وشريط التحكم.', 'success');
    } else {
      showToast('يعمل الأذان الآن — تحكم بالإيقاف أو التأجيل من الشريط بالأعلى.', 'info');
    }
  };

  const handleRequestGPS = async () => {
    setLocating(true);
    try {
      const res = await requestAndSaveCurrentLocation();
      if (res.granted) {
        setPrefs(loadStoredPrayerPrefs());
        setCitySheetOpen(false);
        showToast(res.message, 'success');
      } else {
        showToast(res.message, 'warning');
      }
    } finally {
      setLocating(false);
    }
  };

  const handleApplyManualCoords = () => {
    const parsedLat = Number(manualLat);
    const parsedLng = Number(manualLng);
    if (
      !Number.isFinite(parsedLat) ||
      !Number.isFinite(parsedLng) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      parsedLng < -180 ||
      parsedLng > 180
    ) {
      showToast('إحداثيات غير صالحة', 'danger');
      return;
    }
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || selectedCity.timeZone;
    savePrefs((p) => ({
      ...p,
      useGPS: false,
      cityName: 'إحداثيات مخصصة',
      customCoords: {
        lat: Number(parsedLat.toFixed(4)),
        lng: Number(parsedLng.toFixed(4)),
        timeZone: tz,
      },
    }));
    setCitySheetOpen(false);
    showToast('تم تطبيق الإحداثيات اليدوية', 'success');
  };

  const handleScheduleNotifications = async () => {
    setSchedulingNotif(true);
    try {
      const res = await planRollingNotifications({
        enabledPrayers: prefs.enabledPrayers,
        azkarMorning: settings.notifAzkarMorning,
        azkarEvening: settings.notifAzkarEvening,
        days: 7,
      });
      if (res.granted) {
        updateSettings({ notifAdhan: true });
        showToast(res.message, 'success');
      } else {
        showToast(res.message, 'warning');
      }
    } finally {
      setSchedulingNotif(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <ScreenHeader
        title="مواقيت الصلاة"
        action={
          <IconButton
            label="إعدادات الحساب والضبط"
            variant="ghost"
            onClick={() => setMethodSheetOpen(true)}
          >
            <SlidersHorizontal className="w-5 h-5" />
          </IconButton>
        }
      />

      <div className="max-w-3xl w-full mx-auto px-4 py-4 space-y-4">
        {/* Hero Next Prayer & Hijri Card */}
        <Surface variant="elevated" padding="md" className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs text-[var(--ink-2)]">{hijri.formatted}</p>
              <h2 className="font-amiri text-2xl font-bold text-[var(--ink)] mt-1">
                {prayerData.nextPrayer} · {prayerData.nextPrayerTime}
              </h2>
              <p className="text-xs font-medium text-[var(--primary)] mt-0.5">
                متبقي {prayerData.timeRemaining}
              </p>
            </div>

            <Button
              variant="secondary"
              size="sm"
              icon={<MapPin className="w-4 h-4" />}
              onClick={() => setCitySheetOpen(true)}
            >
              {prefs.cityName || selectedCity.name}
            </Button>
          </div>

          {hijri.isFriday && (
            <div className="pt-2 border-t border-[var(--line)] flex items-center justify-between gap-2">
              <span className="text-xs text-[var(--primary)] font-medium">
                جمعة مباركة — يُستحب قراءة سورة الكهف والإكثار من الصلاة على النبي ﷺ
              </span>
              <Link
                to="/read/18"
                className="text-xs font-semibold text-[var(--primary)] whitespace-nowrap"
              >
                فتح الكهف
              </Link>
            </div>
          )}

          {hijri.isRamadan && (
            <div className="pt-2 border-t border-[var(--line)] text-xs text-[var(--gold)] font-medium">
              شهر رمضان المبارك — أذان المغرب {prayerData.maghrib} · الفجر {prayerData.fajr}
            </div>
          )}
        </Surface>

        {/* Quick Links: Qibla + Monthly Calendar */}
        <div className="grid grid-cols-2 gap-2.5">
          <Button
            variant="secondary"
            icon={<Compass className="w-4 h-4 text-[var(--primary)]" />}
            onClick={() => navigate('/prayer/qibla')}
          >
            القبلة ({toArabicDigits(qibla.degrees, settings.digitsMode)}°)
          </Button>
          <Button
            variant="secondary"
            icon={<Calendar className="w-4 h-4 text-[var(--primary)]" />}
            onClick={() => navigate('/prayer/month')}
          >
            التقويم الشهري
          </Button>
        </div>

        {/* Prayer Times Table */}
        <ListGroup>
          {PRAYER_LIST.map((item) => {
            const timeValue = prayerData[item.key];
            const isNext = prayerData.nextPrayer.startsWith(item.label);
            const notifEnabled = Boolean(prefs.enabledPrayers[item.key]);
            const offsetMin = prefs.offsets[item.key] || 0;
            const assignedVoice =
              item.key !== 'sunrise'
                ? resolveAdhanVoiceForPrayer(
                    adhanVoices,
                    selectedAdhanVoiceId,
                    item.key,
                    prefs.prayerVoiceIds
                  )
                : null;
            const subtitleParts: string[] = [];
            if (isNext) subtitleParts.push('الصلاة القادمة');
            if (assignedVoice) subtitleParts.push(assignedVoice.muezzin || assignedVoice.name);
            if (offsetMin !== 0) {
              subtitleParts.push(
                `${offsetMin > 0 ? '+' : ''}${toArabicDigits(offsetMin, settings.digitsMode)} د`
              );
            }
            return (
              <ListRow
                key={item.key}
                title={item.label}
                subtitle={subtitleParts.length > 0 ? subtitleParts.join(' · ') : undefined}
                onClick={
                  item.key !== 'sunrise'
                    ? () => {
                        setAdhanTargetPrayer(item.key);
                        setAdhanSheetOpen(true);
                      }
                    : undefined
                }
                trailing={
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm tabular-nums ${
                        isNext ? 'font-semibold text-[var(--primary)]' : 'text-[var(--ink)]'
                      }`}
                    >
                      {timeValue}
                    </span>
                    {item.key !== 'sunrise' && (
                      <IconButton
                        label={notifEnabled ? `كتم تنبيه ${item.label}` : `تفعيل تنبيه ${item.label}`}
                        variant="ghost"
                        onClick={() => {
                          triggerHaptic('light', settings.hapticsEnabled);
                          savePrefs((p) => ({
                            ...p,
                            enabledPrayers: {
                              ...p.enabledPrayers,
                              [item.key]: !notifEnabled,
                            },
                          }));
                        }}
                      >
                        {notifEnabled ? (
                          <Bell className="w-4 h-4 text-[var(--primary)]" />
                        ) : (
                          <BellOff className="w-4 h-4 text-[var(--ink-2)]" />
                        )}
                      </IconButton>
                    )}
                  </div>
                }
              />
            );
          })}
        </ListGroup>

        {/* Quick Accuracy Tip */}
        <Surface variant="inset" padding="sm" className="flex items-center justify-between gap-2 text-xs">
          <span className="text-[var(--ink-2)] leading-relaxed">
            هل يفرق الأذان دقيقة إلى ٣ دقائق عن مسجدك؟ اضغط «ضبط الحساب» بالأعلى لتعديل كل فرض بدقة، أو اضغط على أي فرض لتعيين مؤذن خاص به.
          </span>
          <Button size="sm" variant="secondary" onClick={() => setMethodSheetOpen(true)}>
            معايرة الدقائق
          </Button>
        </Surface>

        {/* Muezzin Selection & Interactive Notification Test Card */}
        <Surface variant="elevated" padding="md" className="space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[var(--primary-tint)] text-[var(--primary)] flex items-center justify-center shrink-0">
                <Volume2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--ink-2)]">صوت الأذان العام (غير الفجر)</p>
                <p className="font-amiri text-base font-bold text-[var(--ink)] truncate">
                  {resolveAdhanVoiceForPrayer(adhanVoices, selectedAdhanVoiceId, 'dhuhr', prefs.prayerVoiceIds).name}
                </p>
                <p className="text-xs text-[var(--ink-2)] truncate">
                  الفجر: {resolveAdhanVoiceForPrayer(adhanVoices, selectedAdhanVoiceId, 'fajr', prefs.prayerVoiceIds).muezzin || activeAdhanVoice.name} · لا تُقال «الصلاة خير من النوم» إلا في الفجر
                </p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-sm bg-[var(--surface-2)] border border-[var(--line)] text-xs font-semibold text-[var(--ink-2)] shrink-0">
              {toArabicDigits(enabledAdhanVoices.length, settings.digitsMode)} مؤذن
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as PrayerNameKey[]).map((pk) => {
              const pLabel = PRAYER_LIST.find((x) => x.key === pk)?.label || pk;
              const customAssigned = Boolean(prefs.prayerVoiceIds?.[pk]);
              return (
                <button
                  key={pk}
                  type="button"
                  onClick={() => {
                    setAdhanTargetPrayer(pk);
                    setAdhanSheetOpen(true);
                  }}
                  className={`px-2.5 py-1 rounded-sm text-xs font-semibold border cursor-pointer ${
                    customAssigned
                      ? 'bg-[var(--primary-tint)] border-[var(--primary)] text-[var(--primary)]'
                      : 'bg-[var(--surface-2)] border-[var(--line)] text-[var(--ink-2)]'
                  }`}
                >
                  {pLabel}
                  {customAssigned ? ' ✓' : ''}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={<Volume2 className="w-4 h-4 text-[var(--primary)]" />}
              onClick={() => setAdhanSheetOpen(true)}
            >
              تغيير المؤذن ({toArabicDigits(enabledAdhanVoices.length, settings.digitsMode)})
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={
                adhanState.visible && adhanState.isPlaying ? (
                  <Square className="w-3.5 h-3.5 fill-current text-[var(--danger)]" />
                ) : (
                  <Play className="w-4 h-4 text-[var(--primary)]" />
                )
              }
              onClick={() => {
                if (adhanState.visible && adhanState.isPlaying) {
                  adhanEngine.stop();
                } else {
                  void handleTestAdhanAlert();
                }
              }}
            >
              {adhanState.visible && adhanState.isPlaying
                ? 'إيقاف التجربة'
                : 'تجربة الأذان وإشعار التحكم'}
            </Button>
          </div>

          {nativePerms && (!nativePerms.canScheduleExactAlarms || !nativePerms.ignoringBatteryOptimizations) && (
            <div className="rounded-sm bg-[var(--warning-tint)] border border-[var(--line)] p-3 space-y-2">
              <p className="text-xs font-semibold text-[var(--warning)]">
                لضمان انطلاق الأذان الكامل فورًا حتى بعد غلق التطبيق:
              </p>
              <div className="flex flex-wrap gap-2">
                {!nativePerms.canScheduleExactAlarms && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await openExactAlarmSettings();
                      if (permRefreshTimerRef.current !== null) {
                        window.clearTimeout(permRefreshTimerRef.current);
                      }
                      permRefreshTimerRef.current = window.setTimeout(() => {
                        permRefreshTimerRef.current = null;
                        void getNativeAlarmPermissions()
                          .then(setNativePerms)
                          .catch((err) => console.warn('[PrayerTimesPage] refresh perms failed:', err));
                      }, 1500);
                    }}
                  >
                    السماح بالتنبيهات الدقيقة
                  </Button>
                )}
                {!nativePerms.ignoringBatteryOptimizations && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await openBatteryOptimizationSettings();
                      if (permRefreshTimerRef.current !== null) {
                        window.clearTimeout(permRefreshTimerRef.current);
                      }
                      permRefreshTimerRef.current = window.setTimeout(() => {
                        permRefreshTimerRef.current = null;
                        void getNativeAlarmPermissions()
                          .then(setNativePerms)
                          .catch((err) => console.warn('[PrayerTimesPage] refresh perms failed:', err));
                      }, 1500);
                    }}
                  >
                    استثناء من تحسين البطارية
                  </Button>
                )}
              </div>
            </div>
          )}
        </Surface>

        <Button
          variant="primary"
          fullWidth
          disabled={schedulingNotif}
          icon={<Bell className="w-4 h-4" />}
          onClick={handleScheduleNotifications}
        >
          {schedulingNotif ? 'جاري جدولة التنبيهات...' : 'تفعيل وجدولة تنبيهات الأذان (٧ أيام)'}
        </Button>
      </div>

      <AdhanVoiceSheet
        open={adhanSheetOpen}
        onClose={() => {
          setAdhanSheetOpen(false);
          setAdhanTargetPrayer('default');
        }}
        adhanTargetPrayer={adhanTargetPrayer}
        onChangeTargetPrayer={setAdhanTargetPrayer}
        adhanCategory={adhanCategory}
        onChangeCategory={setAdhanCategory}
        isTargetNonFajr={isTargetNonFajr}
        enabledAdhanVoices={enabledAdhanVoices}
        filteredAdhanVoices={filteredAdhanVoices}
        adhanVoices={adhanVoices}
        activeAdhanVoice={activeAdhanVoice}
        selectedAdhanVoiceId={selectedAdhanVoiceId}
        prefs={prefs}
        adhanState={adhanState}
        voiceRatings={voiceRatings}
        digitsMode={settings.digitsMode}
        onAssignVoice={handleAssignVoice}
        onPreviewVoice={handlePreviewVoice}
        onRateVoice={handleRateVoice}
      />

      <PrayerCitySheet
        open={citySheetOpen}
        onClose={() => setCitySheetOpen(false)}
        locating={locating}
        cityQuery={cityQuery}
        onChangeCityQuery={setCityQuery}
        cityResults={cityResults}
        manualLat={manualLat}
        manualLng={manualLng}
        onChangeManualLat={setManualLat}
        onChangeManualLng={setManualLng}
        onRequestGPS={() => void handleRequestGPS()}
        onSelectCity={(c) => {
          savePrefs((p) => ({
            ...p,
            useGPS: false,
            cityName: c.name,
            customCity: c,
            customCoords: null,
            method: c.method,
          }));
          setCitySheetOpen(false);
          showToast(`تم تعيين المدينة: ${c.name}`, 'success');
        }}
        onApplyManualCoords={handleApplyManualCoords}
      />

      <PrayerMethodSheet
        open={methodSheetOpen}
        onClose={() => setMethodSheetOpen(false)}
        prefs={prefs}
        onSavePrefs={savePrefs}
      />
    </div>
  );
};
